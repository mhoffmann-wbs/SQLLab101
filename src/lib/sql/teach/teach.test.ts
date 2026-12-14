import { describe, expect, it } from 'vitest';
import { bookshop } from '../dataset/index.ts';
import type { Dialect } from '../types.ts';
import { parse, runTeach, TeachError } from './index.ts';

const run = (sql: string, dialect: Dialect = 'postgres') =>
	runTeach(sql, { dialect, tables: bookshop });
const cells = (sql: string, dialect: Dialect = 'postgres') =>
	run(sql, dialect).result.rows.map((r) => r.cells);

function teachError(fn: () => unknown): TeachError {
	try {
		fn();
	} catch (e) {
		if (e instanceof TeachError) return e;
		throw e;
	}
	throw new Error('expected a TeachError');
}

describe('parser', () => {
	it('records where each clause is', () => {
		const sql = 'SELECT title FROM books WHERE price < 15 ORDER BY price LIMIT 3';
		const { spans } = parse(sql);
		expect(sql.slice(spans.select!.start, spans.select!.end)).toBe('SELECT title');
		expect(sql.slice(spans.from!.start, spans.from!.end)).toBe('FROM books');
		expect(sql.slice(spans.where!.start, spans.where!.end)).toBe('WHERE price < 15');
		expect(sql.slice(spans.orderBy!.start, spans.orderBy!.end)).toBe('ORDER BY price');
		expect(sql.slice(spans.limit!.start, spans.limit!.end)).toBe('LIMIT 3');
	});

	it('binds AND tighter than OR, and NOT looser than comparisons', () => {
		const w = parse('SELECT * FROM t WHERE a = 1 OR b = 2 AND NOT c = 3').where!;
		expect(w).toMatchObject({
			kind: 'binary',
			op: 'OR',
			right: { op: 'AND', right: { kind: 'unary' } }
		});
	});

	it('reports clauses from later chapters as unsupported, not as errors', () => {
		for (const sql of [
			'SELECT * FROM books JOIN authors ON 1 = 1',
			'SELECT COUNT(*) FROM books',
			'SELECT author_id FROM books GROUP BY author_id',
			'SELECT * FROM books WHERE id IN (SELECT book_id FROM order_items)',
			'UPDATE books SET stock = 0'
		]) {
			expect(teachError(() => parse(sql)).kind, sql).toBe('unsupported');
		}
	});

	it('gives positions for syntax errors', () => {
		const e = teachError(() => parse('SELECT title FROM books WHERE'));
		expect(e.kind).toBe('syntax');
		expect(e.position).toBe(29);
		expect(teachError(() => parse("SELECT 'oops FROM books")).message).toMatch(/quote/);
		expect(teachError(() => parse('SELECT title books')).kind).toBe('unsupported');
	});
});

describe('steps', () => {
	it('follows the logical order FROM → WHERE → SELECT → DISTINCT → ORDER BY → LIMIT', () => {
		const r = run(
			'SELECT DISTINCT author_id FROM books WHERE price < 20 ORDER BY author_id LIMIT 3'
		);
		expect(r.steps.map((s) => s.kind)).toEqual([
			'from',
			'where',
			'select',
			'distinct',
			'orderBy',
			'limit'
		]);
	});

	it('WHERE marks every row with the verdict, NULL included', () => {
		const where = run('SELECT title FROM books WHERE price < 15').steps[1];
		const weather = where.view.rows.find((r) => r.id === 15)!; // price NULL
		expect(weather).toMatchObject({ verdict: null, state: 'dropped' });
		expect(where.view.rows).toHaveLength(16);
		expect(
			where.out.rows.every((r) => where.view.rows.find((v) => v.id === r.id)?.verdict === true)
		).toBe(true);
	});

	it('SELECT marks the columns it reads', () => {
		const select = run('SELECT title, price * 2 FROM books').steps[1];
		expect(select.view.columns.filter((c) => c.used).map((c) => c.name)).toEqual([
			'title',
			'price'
		]);
		expect(select.out.columns.map((c) => c.computed)).toEqual([false, true]);
	});

	it('DISTINCT points duplicates to their first row', () => {
		const d = run('SELECT DISTINCT country FROM authors').steps[2];
		const ivo = d.view.rows.find((r) => r.id === 1)!; // Germany, first
		const tomas = d.view.rows.find((r) => r.id === 5)!; // Germany again
		expect(ivo.state).toBe('kept');
		expect(tomas).toMatchObject({ state: 'duplicate', duplicateOf: 1 });
	});

	it('ORDER BY shows a sort key that is not selected as an extra column', () => {
		const o = run('SELECT title FROM books ORDER BY price DESC, id').steps[2];
		expect(o.view.columns.map((c) => [c.name, !!c.extra])).toEqual([
			['title', false],
			['price', true],
			['id', true]
		]);
	});

	it('keeps row ids stable through every step', () => {
		const r = run('SELECT title FROM books WHERE stock > 5 ORDER BY title LIMIT 2');
		const ids = r.result.rows.map((x) => x.id);
		// "Cells and Circuits" (book 11) and "Night Kitchen Notes" (book 12): ids are source positions.
		expect(ids).toEqual([10, 11]);
	});
});

describe('dialect rules', () => {
	it('LIKE is case-sensitive only in PostgreSQL', () => {
		const sql = "SELECT title FROM books WHERE title LIKE '%glass%'";
		expect(cells(sql, 'postgres')).toEqual([]);
		expect(cells(sql, 'sqlite')).toHaveLength(2);
		expect(cells(sql, 'mysql')).toHaveLength(2);
	});

	it('ILIKE exists only in PostgreSQL', () => {
		const sql = "SELECT title FROM books WHERE title ILIKE '%glass%'";
		expect(cells(sql, 'postgres')).toHaveLength(2);
		expect(teachError(() => run(sql, 'sqlite')).kind).toBe('runtime');
	});

	it('NULL sorts last ascending in PostgreSQL, first in SQLite and MySQL', () => {
		const sql = 'SELECT price FROM books ORDER BY price';
		expect(cells(sql, 'postgres').at(-1)).toEqual([null]);
		expect(cells(sql, 'sqlite')[0]).toEqual([null]);
		expect(cells(sql, 'mysql')[0]).toEqual([null]);
	});

	it('7 / 2 is 3, except in MySQL', () => {
		expect(cells('SELECT 7 / 2 FROM categories LIMIT 1', 'sqlite')).toEqual([[3]]);
		expect(cells('SELECT 7 / 2 FROM categories LIMIT 1', 'mysql')).toEqual([[3.5]]);
	});

	it('|| is rejected in MySQL; CONCAT with NULL is NULL there', () => {
		expect(teachError(() => run("SELECT name || '!' FROM authors", 'mysql')).message).toMatch(
			/CONCAT/
		);
		const sql = 'SELECT CONCAT(name, city) FROM customers WHERE id = 6';
		expect(cells(sql, 'postgres')).toEqual([['Lucas Martin']]);
		expect(cells(sql, 'mysql')).toEqual([[null]]);
	});

	it('division by zero: error in PostgreSQL, NULL elsewhere', () => {
		expect(teachError(() => run('SELECT 1 / 0 FROM categories', 'postgres')).message).toBe(
			'division by zero'
		);
		expect(cells('SELECT 1 / 0 FROM categories LIMIT 1', 'sqlite')).toEqual([[null]]);
	});

	it('names an unknown column like the engine does', () => {
		expect(teachError(() => run('SELECT nope FROM books', 'postgres')).message).toBe(
			'column "nope" does not exist'
		);
		expect(teachError(() => run('SELECT nope FROM books', 'sqlite')).message).toBe(
			'no such column: nope'
		);
		expect(teachError(() => run('SELECT * FROM nope', 'postgres')).message).toBe(
			'relation "nope" does not exist'
		);
	});
});

describe('MySQL collation', () => {
	it("compares text without case: 'berlin' = 'Berlin'", () => {
		const sql = "SELECT name FROM customers WHERE city = 'berlin'";
		expect(cells(sql, 'postgres')).toEqual([]);
		expect(cells(sql, 'mysql')).toHaveLength(2);
	});
});
