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
			'SELECT * FROM books WHERE id IN (SELECT book_id FROM order_items)',
			'SELECT title FROM books UNION SELECT name FROM authors',
			'WITH cheap AS (SELECT * FROM books) SELECT * FROM cheap',
			'SELECT title, RANK() OVER (ORDER BY price) FROM books',
			'SELECT * FROM books b JOIN authors a USING (id)',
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

describe('functions, grouping and joins', () => {
	it('CAST to integer rounds in PostgreSQL and MySQL, cuts off in SQLite', () => {
		const sql = 'SELECT CAST(price AS INTEGER) FROM books WHERE id = 1';
		expect(cells(sql)).toEqual([[15]]);
		expect(cells(sql, 'sqlite')).toEqual([[14]]);
		expect(cells('SELECT CAST(price AS SIGNED) FROM books WHERE id = 1', 'mysql')).toEqual([[15]]);
		expect(teachError(() => run(sql, 'mysql')).message).toMatch(/SIGNED/);
		expect(teachError(() => run('SELECT price::int FROM books', 'sqlite')).kind).toBe('runtime');
	});

	it('dates: PostgreSQL adds days, MySQL turns the date into a number, SQLite reads the year', () => {
		const sql = 'SELECT ordered_on + 7 FROM orders WHERE id = 1';
		expect(cells(sql)).toEqual([['2024-01-12']]);
		expect(cells(sql, 'mysql')).toEqual([[20240112]]);
		expect(cells(sql, 'sqlite')).toEqual([[2031]]);
		expect(cells("SELECT date(ordered_on, '+1 month') FROM orders WHERE id = 1", 'sqlite')).toEqual(
			[['2024-02-05']]
		);
		expect(
			cells('SELECT DATE_ADD(ordered_on, INTERVAL 1 MONTH) FROM orders WHERE id = 1', 'mysql')
		).toEqual([['2024-02-05']]);
		expect(
			teachError(() => run('SELECT EXTRACT(YEAR FROM ordered_on) FROM orders', 'sqlite')).message
		).toMatch(/strftime/);
	});

	it('functions that exist only in some dialects', () => {
		expect(cells('SELECT LEFT(name, 3) FROM authors WHERE id = 1')).toEqual([['Mar']]);
		expect(teachError(() => run('SELECT LEFT(name, 3) FROM authors', 'sqlite')).message).toBe(
			'no such function: LEFT'
		);
		expect(cells("SELECT LENGTH('Müller') FROM authors WHERE id = 1", 'mysql')).toEqual([[7]]);
		expect(cells("SELECT LENGTH('Müller') FROM authors WHERE id = 1")).toEqual([[6]]);
	});

	it('CASE picks the first WHEN that is TRUE; NULL falls through to ELSE', () => {
		const r = cells(
			"SELECT CASE WHEN price < 12 THEN 'cheap' ELSE 'other' END FROM books WHERE id IN (3, 16)"
		);
		expect(r).toEqual([['cheap'], ['other']]);
	});

	it('GROUP BY: one row per group; columns outside aggregates must be grouped except in SQLite', () => {
		const r = run('SELECT category_id, COUNT(*) FROM books GROUP BY category_id');
		expect(r.steps.map((s) => s.kind)).toEqual(['from', 'groupBy', 'select']);
		expect(r.steps[1].view.rows.every((x) => x.group !== undefined)).toBe(true);
		expect(r.result.rows).toHaveLength(5);
		const bad = 'SELECT category_id, title FROM books GROUP BY category_id';
		expect(teachError(() => run(bad)).message).toMatch(/must appear in the GROUP BY/);
		expect(teachError(() => run(bad, 'mysql')).message).toMatch(/nonaggregated/);
		expect(run(bad, 'sqlite').result.rows).toHaveLength(5);
		// Grouping by the primary key makes the other columns of that table allowed.
		expect(() => run('SELECT id, title, COUNT(*) FROM books GROUP BY id')).not.toThrow();
	});

	it('aggregates are not allowed in WHERE; HAVING filters groups', () => {
		expect(teachError(() => run('SELECT title FROM books WHERE COUNT(*) > 1')).message).toBe(
			'aggregate functions are not allowed in WHERE'
		);
		const r = run('SELECT country FROM customers GROUP BY country HAVING COUNT(*) >= 2');
		const having = r.steps.find((s) => s.kind === 'having')!;
		expect(having.view.columns.map((c) => c.name)).toEqual(['country', 'COUNT(*)']);
		expect(having.view.rows.filter((x) => x.state === 'kept')).toHaveLength(2);
	});

	it('LEFT JOIN pads rows without a partner; INNER JOIN drops them', () => {
		const sql = (type: string) =>
			`SELECT a.name, b.title FROM authors a ${type} JOIN books b ON b.author_id = a.id`;
		const left = run(sql('LEFT')).steps[1];
		const inner = run(sql('INNER')).steps[1];
		expect(left.view.rows.filter((r) => r.state === 'padded')).toHaveLength(1);
		expect(inner.view.rows.filter((r) => r.state === 'dropped')).toHaveLength(1);
		expect(left.out.rows).toHaveLength(17);
		expect(inner.out.rows).toHaveLength(16);
		const ids = left.view.rows.map((r) => r.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('FULL JOIN fails in MySQL', () => {
		const sql =
			'SELECT b.title, c.name FROM books b FULL JOIN categories c ON c.id = b.category_id';
		expect(teachError(() => run(sql, 'mysql')).message).toMatch(/UNION/);
		expect(run(sql).result.rows).toHaveLength(17);
	});

	it('reports an ambiguous column like the engine does', () => {
		const sql = 'SELECT id FROM books JOIN authors ON authors.id = books.author_id';
		expect(teachError(() => run(sql)).message).toBe('column reference "id" is ambiguous');
		expect(teachError(() => run(sql, 'sqlite')).message).toBe('ambiguous column name: id');
	});
});
