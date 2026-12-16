import { describe, expect, it } from 'vitest';
import { bookshop } from '../dataset/index.ts';
import type { Dialect } from '../types.ts';
import { applyScript, parse, runTeach, TeachError } from './index.ts';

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
		const { spans } = parse(sql).selects[0];
		expect(sql.slice(spans.select!.start, spans.select!.end)).toBe('SELECT title');
		expect(sql.slice(spans.from!.start, spans.from!.end)).toBe('FROM books');
		expect(sql.slice(spans.where!.start, spans.where!.end)).toBe('WHERE price < 15');
		expect(sql.slice(spans.orderBy!.start, spans.orderBy!.end)).toBe('ORDER BY price');
		expect(sql.slice(spans.limit!.start, spans.limit!.end)).toBe('LIMIT 3');
	});

	it('binds AND tighter than OR, and NOT looser than comparisons', () => {
		const w = parse('SELECT * FROM t WHERE a = 1 OR b = 2 AND NOT c = 3').selects[0].where!;
		expect(w).toMatchObject({
			kind: 'binary',
			op: 'OR',
			right: { op: 'AND', right: { kind: 'unary' } }
		});
	});

	it('reports clauses from later chapters as unsupported, not as errors', () => {
		for (const sql of [
			'SELECT title, RANK() OVER w FROM books WINDOW w AS (ORDER BY price)',
			'WITH RECURSIVE n AS (SELECT 1) SELECT * FROM n',
			'SELECT title FROM books WHERE price > ALL (SELECT price FROM books)',
			'SELECT * FROM books b JOIN authors a USING (id)',
			'CREATE INDEX i ON books (title)'
		]) {
			expect(teachError(() => parse(sql)).kind, sql).toBe('unsupported');
		}
	});

	it('gives positions for syntax errors', () => {
		const e = teachError(() => parse('SELECT title FROM books WHERE'));
		expect(e.kind).toBe('syntax');
		expect(e.position).toBe(29);
		expect(teachError(() => parse("SELECT 'oops FROM books")).message).toMatch(/quote/);
		expect(teachError(() => parse('SELECT title books x')).kind).toBe('syntax');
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

describe('subqueries and CTEs', () => {
	it('runs an uncorrelated subquery once and shows its steps before the clause that uses it', () => {
		const r = run('SELECT title FROM books WHERE price > (SELECT AVG(price) FROM books)');
		expect(r.steps.map((s) => `${s.depth}:${s.kind}`)).toEqual([
			'0:from',
			'1:from',
			'1:select',
			'1:subquery',
			'0:where',
			'0:select'
		]);
		const where = r.steps[4];
		expect(where.view.columns[0].sub).toBe(true);
		expect(where.correlated).toBe(false);
	});

	it('a correlated subquery runs per row; its steps are not shown', () => {
		const r = run(
			'SELECT name FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)'
		);
		expect(r.steps.map((s) => s.kind)).toEqual(['from', 'where', 'select']);
		expect(r.steps[1].correlated).toBe(true);
		expect(r.result.rows).toHaveLength(8);
	});

	it('a scalar subquery with several rows: error in PostgreSQL and MySQL, first row in SQLite', () => {
		const sql = 'SELECT title FROM books WHERE price = (SELECT price FROM books WHERE stock = 0)';
		expect(teachError(() => run(sql)).message).toMatch(/more than one row/);
		expect(teachError(() => run(sql, 'mysql')).message).toMatch(/more than 1 row/);
		expect(cells(sql, 'sqlite')).toEqual([['A Map of Tea']]);
	});

	it('MySQL refuses LIMIT inside an IN subquery and a derived table without alias', () => {
		const sql = 'SELECT title FROM books WHERE id IN (SELECT book_id FROM order_items LIMIT 3)';
		expect(teachError(() => run(sql, 'mysql')).message).toMatch(/LIMIT & IN/);
		expect(cells(sql, 'sqlite')).toHaveLength(3);
		const derived = 'SELECT COUNT(*) FROM (SELECT DISTINCT country FROM authors)';
		expect(teachError(() => run(derived, 'mysql')).message).toMatch(/own alias/);
		expect(cells(derived)).toEqual([[7]]);
	});

	it('a CTE runs first and is then read like a table; column names can be renamed', () => {
		const r = run('WITH s (n) AS (SELECT COUNT(*) FROM books) SELECT n FROM s');
		expect(r.steps.map((s) => s.kind)).toEqual(['from', 'select', 'subquery', 'from', 'select']);
		expect(r.steps[2].sub).toEqual({ kind: 'cte', name: 's' });
		expect(r.steps[0].scope).toEqual({ kind: 'cte', name: 's' });
		expect(r.result.columns[0].name).toBe('n');
		expect(r.result.rows[0].cells).toEqual([16]);
	});

	it('NOT IN with a NULL in the list finds nothing', () => {
		expect(
			cells('SELECT title FROM books WHERE id NOT IN (SELECT category_id FROM books)')
		).toEqual([]);
	});
});

describe('set operations', () => {
	it('UNION removes duplicates across both queries; UNION ALL keeps them', () => {
		const u = run('SELECT country FROM authors UNION SELECT country FROM customers');
		const step = u.steps.find((s) => s.kind === 'setop')!;
		expect(step.view.rows).toHaveLength(18);
		expect(step.view.rows.filter((r) => r.state === 'duplicate').length).toBe(18 - 9);
		expect(u.result.rows).toHaveLength(9);
		expect(
			run('SELECT country FROM authors UNION ALL SELECT country FROM customers').result.rows
		).toHaveLength(18);
	});

	it('INTERSECT binds tighter except in SQLite', () => {
		const sql =
			"SELECT country FROM authors UNION SELECT country FROM customers INTERSECT SELECT 'UK'";
		expect(cells(sql)).toHaveLength(7);
		expect(cells(sql, 'sqlite')).toEqual([['UK']]);
	});

	it('INTERSECT ALL and EXCEPT ALL count duplicates; SQLite has neither', () => {
		const sql = 'SELECT country FROM customers EXCEPT ALL SELECT country FROM authors';
		// Germany 5× minus 2×, UK 3× minus 1×, Italy, France
		expect(cells(sql)).toHaveLength(7);
		expect(teachError(() => run(sql, 'sqlite')).message).toMatch(/ALL/);
	});

	it('the queries must have the same number of columns; PostgreSQL also wants matching types', () => {
		const e = teachError(() => run('SELECT id, name FROM authors UNION SELECT id FROM books'));
		expect(e.message).toMatch(/same number of columns/);
		const types = 'SELECT name FROM authors UNION SELECT born_year FROM authors';
		expect(teachError(() => run(types)).message).toMatch(/text and integer cannot be matched/);
		expect(cells(types, 'sqlite')).toHaveLength(16);
	});

	it('ORDER BY after a UNION sorts the combined rows, by output columns only', () => {
		const r = run(
			'SELECT name FROM authors UNION ALL SELECT name FROM categories ORDER BY name LIMIT 2'
		);
		expect(r.steps.slice(-2).map((s) => s.kind)).toEqual(['orderBy', 'limit']);
		expect(r.result.rows.map((x) => x.cells[0])).toEqual(['Ada Okafor', 'Cooking']);
		expect(
			teachError(() =>
				run('SELECT name FROM authors UNION SELECT name FROM categories ORDER BY LENGTH(name)')
			).kind
		).toBe('runtime');
	});
});

describe('window functions', () => {
	it('run after WHERE and before SELECT, and keep every row', () => {
		const r = run(
			'SELECT title, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) AS r FROM books WHERE stock > 0'
		);
		expect(r.steps.map((s) => s.kind)).toEqual(['from', 'where', 'window', 'select']);
		const w = r.steps[2];
		expect(w.view.rows).toHaveLength(r.steps[1].out.rows.length);
		expect(w.window?.partitions).toBe(4);
		expect(w.view.rows.every((x) => x.group !== undefined)).toBe(true);
	});

	it('RANK leaves gaps after ties, DENSE_RANK does not, ROW_NUMBER counts on', () => {
		const rows = cells(
			"SELECT RANK() OVER (ORDER BY status), DENSE_RANK() OVER (ORDER BY status), ROW_NUMBER() OVER (ORDER BY status, id) FROM orders WHERE status IN ('cancelled', 'pending')"
		);
		expect(rows.map((x) => x[0]).sort()).toEqual([1, 1, 3, 3, 3]);
		expect(rows.map((x) => x[1]).sort()).toEqual([1, 1, 2, 2, 2]);
		expect(rows.map((x) => x[2]).sort()).toEqual([1, 2, 3, 4, 5]);
	});

	it('NULL ranks first in PostgreSQL (DESC), last in SQLite', () => {
		const sql = 'SELECT id, RANK() OVER (ORDER BY price DESC) FROM books WHERE id = 16 OR id = 11';
		expect(cells(sql)).toEqual([
			[11, 2],
			[16, 1]
		]);
		expect(cells(sql, 'sqlite')).toEqual([
			[11, 1],
			[16, 2]
		]);
	});

	it('the default frame with ORDER BY includes tied rows; ROWS counts rows', () => {
		const peers = cells(
			'SELECT order_id, SUM(quantity) OVER (ORDER BY order_id) FROM order_items WHERE order_id <= 2'
		);
		expect(peers.map((x) => x[1])).toEqual([3, 3, 4]);
		const rows = cells(
			'SELECT order_id, SUM(quantity) OVER (ORDER BY order_id, book_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM order_items WHERE order_id <= 2'
		);
		expect(rows.map((x) => x[1])).toEqual([1, 3, 4]);
	});

	it('are not allowed in WHERE', () => {
		const sql = 'SELECT title FROM books WHERE ROW_NUMBER() OVER (ORDER BY id) <= 3';
		expect(teachError(() => run(sql)).message).toMatch(/not allowed in WHERE/);
		expect(teachError(() => run(sql, 'sqlite')).message).toMatch(/misuse of window function/);
	});
});

describe('INSERT, UPDATE and DELETE', () => {
	const steps = (sql: string, dialect: Dialect = 'postgres') =>
		run(sql, dialect).steps.map((s) => s.kind);
	const err = (sql: string, dialect: Dialect = 'postgres') =>
		teachError(() => run(sql, dialect)).message;

	it('shows UPDATE as FROM, WHERE and the change, with the old values', () => {
		const r = run('UPDATE books SET price = 9.99 WHERE stock = 0');
		expect(steps('UPDATE books SET price = 9.99 WHERE stock = 0')).toEqual([
			'from',
			'where',
			'update'
		]);
		const last = r.steps.at(-1)!;
		const changed = last.view.rows.filter((row) => row.state === 'changed');
		expect(changed.length).toBe(r.affected);
		expect(changed[0].before).toBeDefined();
		expect(last.view.columns.filter((c) => c.target).map((c) => c.name)).toEqual(['price']);
	});

	it('counts rows whose values stay the same, which MySQL leaves out', () => {
		const last = run('UPDATE books SET stock = stock WHERE id < 4').steps.at(-1)!;
		expect(last).toMatchObject({ affected: 3, unchanged: 3 });
	});

	it('shows DELETE without WHERE removing every row', () => {
		const r = run('DELETE FROM order_items');
		expect(steps('DELETE FROM order_items')).toEqual(['from', 'delete']);
		expect(r.result.rows).toEqual([]);
		expect(r.steps.at(-1)!.view.rows.every((row) => row.state === 'dropped')).toBe(true);
	});

	it('shows INSERT … VALUES as the new rows, then the table', () => {
		const r = run("INSERT INTO categories (id, name) VALUES (9, 'Travel'), (10, 'Art')");
		expect(r.steps.map((s) => s.kind)).toEqual(['values', 'insert']);
		expect(r.steps[1].view.rows.filter((row) => row.state === 'added').length).toBe(2);
		expect(r.affected).toBe(2);
	});

	it('stores values as the column type says', () => {
		const sql =
			"INSERT INTO books (id, title, author_id, stock, price) VALUES (30, 'X', 1, '7', 12.345)";
		const row = (d: Dialect) => run(sql, d).result.rows.at(-1)!.cells;
		expect(row('postgres')).toEqual([30, 'X', 1, null, null, 12.35, 7]);
		expect(row('sqlite')).toEqual([30, 'X', 1, null, null, 12.345, 7]);
		expect(err("UPDATE books SET stock = 'many' WHERE id = 1")).toBe(
			'invalid input syntax for type integer: "many"'
		);
		expect(err("UPDATE books SET stock = 'many' WHERE id = 1", 'mysql')).toMatch(
			/Incorrect integer value/
		);
	});

	it('numbers a missing id only in SQLite (INTEGER PRIMARY KEY)', () => {
		const sql = "INSERT INTO categories (name) VALUES ('Travel')";
		expect(run(sql, 'sqlite').result.rows.at(-1)!.cells[0]).toBe(6);
		expect(err(sql)).toMatch(/null value in column "id"/);
		expect(err(sql, 'mysql')).toBe("Column 'id' cannot be null");
	});

	it('checks NOT NULL, keys and foreign keys like each dialect', () => {
		expect(err('UPDATE books SET title = NULL WHERE id = 1', 'sqlite')).toBe(
			'NOT NULL constraint failed: books.title'
		);
		expect(err("INSERT INTO categories VALUES (1, 'Travel')")).toBe(
			'duplicate key value violates unique constraint "categories_pkey"'
		);
		expect(err("INSERT INTO categories VALUES (1, 'Travel')", 'mysql')).toBe(
			"Duplicate entry '1' for key 'categories.PRIMARY'"
		);
		expect(err("INSERT INTO categories VALUES (9, 'poetry')", 'mysql')).toMatch(/Duplicate entry/);
		expect(() => run("INSERT INTO categories VALUES (9, 'poetry')")).not.toThrow();
		expect(err('UPDATE books SET author_id = 99 WHERE id = 1')).toMatch(
			/violates foreign key constraint "books_author_id_fkey"/
		);
		expect(err('DELETE FROM authors WHERE id = 1', 'sqlite')).toBe('FOREIGN KEY constraint failed');
		expect(err('DELETE FROM authors WHERE id = 1', 'mysql')).toMatch(
			/Cannot delete or update a parent row/
		);
		expect(err('DELETE FROM employees WHERE id = 1')).toMatch(/employees_manager_id_fkey/);
	});

	it('rejects wrong columns and value counts', () => {
		expect(err('INSERT INTO categories VALUES (9)', 'sqlite')).toBe(
			'table categories has 2 columns but 1 values were supplied'
		);
		expect(err("INSERT INTO categories (id) VALUES (9, 'x')")).toBe(
			'INSERT has more expressions than target columns'
		);
		expect(err("INSERT INTO categories (id, label) VALUES (9, 'x')")).toBe(
			'column "label" of relation "categories" does not exist'
		);
		expect(err('UPDATE books SET price = MAX(price)')).toBe(
			'aggregate functions are not allowed in UPDATE'
		);
		expect(err('UPDATE books b SET stock = 1', 'sqlite')).toBe('near "b": syntax error');
	});

	it('hands back the changed rows with RETURNING (not in MySQL)', () => {
		const r = run('UPDATE books SET stock = stock + 1 WHERE id < 3 RETURNING id, stock');
		expect(r.steps.map((s) => s.kind)).toEqual(['from', 'where', 'update', 'returning']);
		expect(r.returned?.rows.map((x) => x.cells)).toEqual([
			[1, 13],
			[2, 5]
		]);
		// DELETE returns the old values
		expect(
			run('DELETE FROM categories WHERE id = 5 RETURNING name').returned?.rows[0].cells
		).toEqual(['Poetry']);
		expect(
			teachError(() => run('DELETE FROM books WHERE id = 1 RETURNING title', 'mysql')).message
		).toMatch(/near 'RETURNING title'/);
	});

	it('reads values from another table: UPDATE … FROM, MySQL UPDATE … JOIN', () => {
		const tables = applyScript(
			'CREATE TABLE deliveries (book_id INTEGER, quantity INTEGER); INSERT INTO deliveries VALUES (3, 10), (7, 5), (7, 1)',
			{ dialect: 'postgres', tables: bookshop }
		);
		const go = (sql: string, dialect: Dialect) => runTeach(sql, { dialect, tables });
		const err = (sql: string, dialect: Dialect) => teachError(() => go(sql, dialect)).message;
		const from =
			'UPDATE books SET stock = stock + d.quantity FROM deliveries d WHERE d.book_id = books.id';
		const join =
			'UPDATE books JOIN deliveries d ON d.book_id = books.id SET stock = stock + d.quantity';
		for (const [sql, dialect] of [
			[from, 'postgres'],
			[join, 'mysql']
		] as const) {
			const r = go(sql, dialect);
			expect(r.steps.find((s) => s.kind === 'join')).toBeDefined();
			// book 7 matches two deliveries: changed once, with the first, and flagged
			const update = r.steps.find((s) => s.kind === 'update')!;
			expect(update).toMatchObject({ affected: 2, ambiguous: 1 });
			expect(r.result.rows[2].cells.at(-1)).toBe(10);
			expect(r.result.rows[6].cells.at(-1)).toBe(7);
			// the hidden row position never shows
			expect(r.steps.every((s) => s.view.columns.length < 10)).toBe(true);
		}
		expect(err(from, 'mysql')).toMatch(/near 'FROM deliveries d WHERE/);
		expect(err(join, 'postgres')).toBe('syntax error at or near "JOIN"');
		expect(err(join, 'sqlite')).toBe('near "JOIN": syntax error');
		expect(err('UPDATE books SET books.stock = 1', 'postgres')).toBe(
			'column "books" of relation "books" does not exist'
		);
		expect(err('UPDATE books SET books.stock = 1', 'sqlite')).toBe('near ".": syntax error');
		expect(
			teachError(() =>
				go('UPDATE books b JOIN deliveries d ON d.book_id = b.id SET d.quantity = 0', 'mysql')
			).kind
		).toBe('unsupported');
	});

	it('fills DEFAULT and DEFAULT VALUES from the column defaults, per dialect', () => {
		const tables = applyScript(
			"CREATE TABLE notes (id INT PRIMARY KEY, body TEXT DEFAULT 'none', stars INT DEFAULT 3)",
			{ dialect: 'postgres', tables: bookshop }
		);
		const r = runTeach("INSERT INTO notes VALUES (1, DEFAULT, 5), (2, 'ok', DEFAULT)", {
			dialect: 'mysql',
			tables
		});
		expect(r.result.rows.map((x) => x.cells)).toEqual([
			[1, 'none', 5],
			[2, 'ok', 3]
		]);
		const err = (sql: string, dialect: Dialect) =>
			teachError(() => runTeach(sql, { dialect, tables })).message;
		expect(err('INSERT INTO notes VALUES (1, DEFAULT, 5)', 'sqlite')).toBe(
			'near "DEFAULT": syntax error'
		);
		expect(err('INSERT INTO notes DEFAULT VALUES', 'mysql')).toMatch(/near 'DEFAULT VALUES'/);
		expect(teachError(() => run('SELECT DEFAULT')).kind).toBe('syntax');
		expect(teachError(() => run('UPDATE books SET stock = DEFAULT')).kind).toBe('unsupported');
	});

	const upsert =
		"INSERT INTO books (id, title, author_id, stock) VALUES (17, 'Tide Tables', 1, 5), (3, 'A Map of Tea', 3, 20)";
	it('decides per new row in an upsert: insert, update or skip', () => {
		const r = run(`${upsert} ON CONFLICT (id) DO UPDATE SET stock = excluded.stock`);
		expect(r.steps.map((s) => s.kind)).toEqual(['values', 'conflict', 'insert']);
		const conflict = r.steps[1];
		expect(conflict.view.rows.map((x) => x.upsert)).toEqual([
			{ action: 'insert' },
			{ action: 'update', key: 'id = 3' }
		]);
		expect(conflict.upsert).toMatchObject({ inserted: 1, updated: 1, skipped: 0, mysql: 3 });
		const changed = r.steps[2].view.rows.find((x) => x.state === 'changed');
		expect(changed?.before?.[changed.cells.length - 1]).not.toBe(changed?.cells.at(-1));
		expect(r.affected).toBe(2);
		const skip = run(`${upsert} ON CONFLICT DO NOTHING`);
		expect(skip.steps[1].view.rows.map((x) => x.upsert?.action)).toEqual(['insert', 'skip']);
		expect(skip.affected).toBe(1);
	});

	it('models ON DUPLICATE KEY UPDATE in MySQL', () => {
		const r = run(`${upsert} AS new ON DUPLICATE KEY UPDATE stock = new.stock`, 'mysql');
		expect(r.affected).toBe(2);
		expect(r.steps[1].upsert?.mysql).toBe(3); // 1 per new row, 2 per changed row
		expect(r.result.rows.find((x) => x.cells[0] === 3)?.cells).toContain(20);
		// any key counts, and MySQL compares text without case
		const p = run(
			"INSERT INTO categories (id, name) VALUES (9, 'poetry') AS new ON DUPLICATE KEY UPDATE name = new.name",
			'mysql'
		);
		expect(p.steps[1].view.rows[0].upsert).toEqual({ action: 'update', key: "name = 'poetry'" });
		// INSERT IGNORE skips a taken key (MySQL only)
		const ignore = run(upsert.replace('INSERT', 'INSERT IGNORE'), 'mysql');
		expect(ignore.steps[1].view.rows.map((x) => x.upsert?.action)).toEqual(['insert', 'skip']);
		expect(teachError(() => run(upsert.replace('INSERT', 'INSERT IGNORE'))).message).toBe(
			'syntax error at or near "IGNORE"'
		);
		// a row that gets its own values back isn't counted
		const same = run(`${upsert} AS new ON DUPLICATE KEY UPDATE stock = books.stock`, 'mysql');
		expect(same.steps[1].upsert?.mysql).toBe(1);
	});

	it("words the dialects' upsert errors like the engines", () => {
		expect(teachError(() => run(`${upsert} ON CONFLICT (id) DO NOTHING`, 'mysql')).message).toMatch(
			/near 'ON CONFLICT \(id\) DO NOTHING'/
		);
		expect(
			teachError(() => run(`${upsert} AS new ON DUPLICATE KEY UPDATE stock = new.stock`)).message
		).toBe('syntax error at or near "AS"');
		expect(
			teachError(() => run(`${upsert} ON DUPLICATE KEY UPDATE stock = 1`, 'sqlite')).message
		).toBe('near "DUPLICATE": syntax error');
		expect(
			teachError(() => run(`${upsert} ON CONFLICT (id) DO UPDATE SET stock = stock + 1`)).message
		).toBe('column reference "stock" is ambiguous');
		// SQLite reads a bare column as the existing row's
		expect(
			run(`${upsert} ON CONFLICT (id) DO UPDATE SET stock = stock + 1`, 'sqlite').result.rows.find(
				(x) => x.cells[0] === 3
			)?.cells
		).toContain(1);
		expect(teachError(() => run(`${upsert} ON CONFLICT (title) DO NOTHING`)).message).toBe(
			'there is no unique or exclusion constraint matching the ON CONFLICT specification'
		);
	});
});

describe('CREATE, ALTER and DROP TABLE', () => {
	const R =
		'CREATE TABLE r (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER CHECK (rating BETWEEN 1 AND 5), code VARCHAR(3), n NUMERIC(4, 2), UNIQUE (book_id, code))';
	const after = (setup: string, sql: string, dialect: Dialect = 'postgres') =>
		runTeach(sql, { dialect, tables: applyScript(setup, { dialect, tables: bookshop }) });
	const err = (setup: string, sql: string, dialect: Dialect = 'postgres') =>
		teachError(() => after(setup, sql, dialect)).message;

	it('turns CREATE TABLE into a table with typed, badged columns', () => {
		const r = run(R);
		expect(r.steps.map((s) => s.kind)).toEqual(['create']);
		const cols = r.steps[0].view.columns;
		expect(cols.map((c) => c.declared)).toEqual([
			'INTEGER',
			'INTEGER',
			'INTEGER',
			'VARCHAR(3)',
			'NUMERIC(4, 2)'
		]);
		expect(cols[0].badges).toEqual(['PRIMARY KEY']);
		expect(cols[1].badges).toEqual([
			'NOT NULL',
			'UNIQUE (book_id, code)',
			'→ books.id ON DELETE CASCADE'
		]);
		expect(r.tables.at(-1)!.name).toBe('r');
	});

	it('checks CHECK, length, precision and composite UNIQUE per dialect', () => {
		expect(err(R, "INSERT INTO r VALUES (1, 1, 7, 'a', 1)")).toBe(
			'new row for relation "r" violates check constraint "r_rating_check"'
		);
		expect(err(R, "INSERT INTO r VALUES (1, 1, 7, 'a', 1)", 'sqlite')).toBe(
			'CHECK constraint failed: rating BETWEEN 1 AND 5'
		);
		expect(err(R, "INSERT INTO r VALUES (1, 1, 3, 'abcd', 1)")).toBe(
			'value too long for type character varying(3)'
		);
		expect(() => after(R, "INSERT INTO r VALUES (1, 1, 3, 'abcd', 1)", 'sqlite')).not.toThrow();
		expect(err(R, "INSERT INTO r VALUES (1, 1, 3, 'a', 123.4)")).toBe('numeric field overflow');
		const two = `${R}; INSERT INTO r VALUES (1, 1, 3, 'a', 1)`;
		expect(err(two, "INSERT INTO r VALUES (2, 1, 4, 'a', 2)")).toBe(
			'duplicate key value violates unique constraint "r_book_id_code_key"'
		);
	});

	it('numbers rows as each dialect declares it', () => {
		const ids = (setup: string, d: Dialect) =>
			after(setup, "INSERT INTO t (x) VALUES ('a'), ('b')", d).result.rows.map((r) => r.cells[0]);
		expect(ids('CREATE TABLE t (id SERIAL PRIMARY KEY, x TEXT)', 'postgres')).toEqual([1, 2]);
		expect(ids('CREATE TABLE t (id INTEGER PRIMARY KEY AUTOINCREMENT, x TEXT)', 'sqlite')).toEqual([
			1, 2
		]);
		expect(ids('CREATE TABLE t (id INT AUTO_INCREMENT PRIMARY KEY, x TEXT)', 'mysql')).toEqual([
			1, 2
		]);
		// SQLite: INT (not INTEGER) PRIMARY KEY is no rowid, and AUTO_INCREMENT is part of the type name
		expect(ids('CREATE TABLE t (id INT PRIMARY KEY, x TEXT)', 'sqlite')).toEqual([null, null]);
		expect(ids('CREATE TABLE t (id INT AUTO_INCREMENT PRIMARY KEY, x TEXT)', 'sqlite')).toEqual([
			null,
			null
		]);
		// PostgreSQL's sequence doesn't look at ids you gave yourself
		expect(
			err(
				"CREATE TABLE t (id INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, x TEXT); INSERT INTO t VALUES (1, 'a')",
				"INSERT INTO t (x) VALUES ('b')"
			)
		).toBe('duplicate key value violates unique constraint "t_pkey"');
		expect(err('', 'CREATE TABLE t (id INT AUTO_INCREMENT PRIMARY KEY)')).toBe(
			'syntax error at or near "AUTO_INCREMENT"'
		);
	});

	it('cascades or clears on delete', () => {
		const setup = `${R}; INSERT INTO r VALUES (1, 16, 5, 'a', 1), (2, 2, 4, 'b', 1)`;
		const del = after(setup, 'DELETE FROM books WHERE id = 16');
		expect(del.steps.map((s) => s.kind)).toEqual(['from', 'where', 'delete', 'cascade']);
		expect(del.steps[3].cascade).toEqual({ table: 'r', deleted: 1, nulled: 0 });
		expect(del.tables.find((t) => t.name === 'r')!.rows).toHaveLength(1);
		const notes =
			'CREATE TABLE n (id INTEGER PRIMARY KEY, author_id INTEGER REFERENCES authors (id) ON DELETE SET NULL); INSERT INTO n VALUES (1, 8), (2, 1)';
		const cleared = after(notes, 'DELETE FROM authors WHERE id = 8');
		expect(cleared.tables.find((t) => t.name === 'n')!.rows).toEqual([
			[1, null],
			[2, 1]
		]);
	});

	it('alters and drops tables with each dialect’s limits', () => {
		const add = run('ALTER TABLE books ADD COLUMN pages INTEGER');
		expect(add.result.columns.at(-1)!.name).toBe('pages');
		expect(
			teachError(() => run('ALTER TABLE books ADD COLUMN isbn TEXT UNIQUE', 'sqlite')).message
		).toBe('Cannot add a UNIQUE column');
		expect(teachError(() => run('ALTER TABLE books ADD COLUMN isbn TEXT NOT NULL')).message).toBe(
			'column "isbn" of relation "books" contains null values'
		);
		expect(teachError(() => run('ALTER TABLE customers DROP COLUMN email', 'sqlite')).message).toBe(
			'cannot drop UNIQUE column: "email"'
		);
		expect(() => run('ALTER TABLE customers DROP COLUMN email')).not.toThrow();
		expect(teachError(() => run('DROP TABLE authors')).message).toBe(
			'cannot drop table authors because other objects depend on it'
		);
		expect(teachError(() => run('DROP TABLE authors', 'sqlite')).message).toBe(
			'FOREIGN KEY constraint failed'
		);
		const renamed = run('ALTER TABLE authors RENAME TO writers');
		expect(renamed.tables.find((t) => t.name === 'books')!.columns[2].references).toBe(
			'writers.id'
		);
	});

	it('makes a table from a query with CREATE TABLE … AS', () => {
		const r = run(
			'CREATE TABLE cheap AS SELECT id, title, price, 1 + 1 FROM books WHERE price < 10'
		);
		expect(r.steps.map((s) => s.kind)).toEqual(['from', 'where', 'select', 'create']);
		expect(r.result.columns.map((c) => c.name)).toEqual(['id', 'title', 'price', '?column?']);
		const cheap = r.tables.find((t) => t.name === 'cheap')!;
		expect(cheap.primaryKey).toEqual([]);
		expect(cheap.columns[2]).toMatchObject({ type: 'decimal', scale: 2 });
		// SQLite numbers repeated column names
		expect(
			run(
				'CREATE TABLE t AS SELECT b.id, a.id FROM books b JOIN authors a ON a.id = b.author_id',
				'sqlite'
			).result.columns.map((c) => c.name)
		).toEqual(['id', 'id:1']);
		expect(
			teachError(() =>
				run('CREATE TABLE t AS SELECT b.id, a.id FROM books b JOIN authors a ON a.id = b.author_id')
			).message
		).toBe('column "id" specified more than once');
	});

	it('adds constraints to a table, checking its rows first', () => {
		const err = (sql: string, dialect: Dialect = 'postgres') =>
			teachError(() => run(sql, dialect)).message;
		expect(err('ALTER TABLE books ADD CHECK (price > 10)')).toBe(
			'check constraint "books_price_check" of relation "books" is violated by some row'
		);
		expect(err('ALTER TABLE books ADD CHECK (price > 10)', 'sqlite')).toBe('constraint failed');
		expect(err('ALTER TABLE books ADD CONSTRAINT one_each UNIQUE (author_id)')).toBe(
			'could not create unique index "one_each"'
		);
		expect(err('ALTER TABLE books ADD CONSTRAINT one_each UNIQUE (author_id)', 'mysql')).toBe(
			"Duplicate entry '1' for key 'books.one_each'"
		);
		expect(err('ALTER TABLE customers ADD UNIQUE (email)', 'sqlite')).toBe(
			'near "UNIQUE": syntax error'
		);
		// a named constraint keeps its name in later errors
		const tables = applyScript('ALTER TABLE books ADD CONSTRAINT price_ok CHECK (price > 0)', {
			dialect: 'sqlite',
			tables: bookshop
		});
		expect(
			teachError(() =>
				runTeach('UPDATE books SET price = -1 WHERE id = 1', { dialect: 'sqlite', tables })
			).message
		).toBe('CHECK constraint failed: price_ok');
		const pk = applyScript('CREATE TABLE t (a INTEGER, b TEXT)', {
			dialect: 'postgres',
			tables: bookshop
		});
		const added = runTeach('ALTER TABLE t ADD PRIMARY KEY (a)', {
			dialect: 'postgres',
			tables: pk
		});
		expect(added.tables.find((t) => t.name === 't')).toMatchObject({ primaryKey: ['a'] });
	});

	it('changes a column type: PostgreSQL ALTER COLUMN … TYPE, MySQL MODIFY', () => {
		const r = run('ALTER TABLE books ALTER COLUMN price TYPE INTEGER');
		expect(r.result.rows[0].cells[5]).toBe(15);
		const changed = r.steps[0].view.rows.filter((x) => x.state === 'changed');
		expect(changed.length).toBeGreaterThan(0);
		expect(teachError(() => run('ALTER TABLE books ALTER COLUMN title TYPE INTEGER')).message).toBe(
			'column "title" cannot be cast automatically to type integer'
		);
		expect(
			run('ALTER TABLE books ALTER COLUMN stock TYPE BOOLEAN USING stock > 0').result.rows[2]
				.cells[6]
		).toBe(false);
		expect(
			teachError(() => run('ALTER TABLE books ALTER COLUMN stock TYPE TEXT', 'sqlite')).message
		).toBe('near "TYPE": syntax error');
		expect(teachError(() => run('ALTER TABLE books MODIFY stock BIGINT')).message).toBe(
			'syntax error at or near "MODIFY"'
		);
		const modify = run('ALTER TABLE books MODIFY title VARCHAR(40)', 'mysql');
		// MODIFY drops the NOT NULL it doesn't repeat
		const title = modify.tables.find((t) => t.name === 'books')!.columns[1];
		expect(title.length).toBe(40);
		expect(title.notNull).toBeUndefined();
		expect(
			teachError(() => run('ALTER TABLE books MODIFY title VARCHAR(5)', 'mysql')).message
		).toBe("Data truncated for column 'title' at row 1");
	});
});
