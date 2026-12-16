import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compareResults } from '../compare.ts';
import { bookshop, datasetScript } from '../dataset/index.ts';
import type { Engine, ExecOutcome, Runnable, StatementResult } from '../types.ts';
import { createNodeEngine } from './node.ts';

const engines = {} as Record<Runnable, Engine>;

beforeAll(async () => {
	for (const d of ['postgres', 'sqlite'] as const) {
		engines[d] = await createNodeEngine(d);
		await engines[d].reset(datasetScript(d));
	}
}, 30_000);

afterAll(async () => {
	for (const e of Object.values(engines)) await e.close();
});

function only(outcome: ExecOutcome): StatementResult {
	if (!outcome.ok) throw new Error(outcome.error);
	expect(outcome.results).toHaveLength(1);
	return outcome.results[0];
}

describe.each(['postgres', 'sqlite'] as const)('%s engine', (dialect) => {
	it('loads every table of the dataset with all rows', async () => {
		for (const t of bookshop) {
			const r = only(await engines[dialect].exec(`SELECT COUNT(*) AS n FROM ${t.name}`));
			expect(r.rows[0][0], t.name).toBe(t.rows.length);
			expect(r.columns[0]).toEqual({ name: 'n', kind: 'number' });
		}
	});

	it('reports one result per statement, with changed-row counts for DML', async () => {
		const out = await engines[dialect].exec(
			'CREATE TABLE tmp (x INTEGER); INSERT INTO tmp VALUES (1), (2), (3); UPDATE tmp SET x = x + 1 WHERE x > 1; SELECT x FROM tmp ORDER BY x; DROP TABLE tmp;'
		);
		if (!out.ok) throw new Error(out.error);
		expect(out.results.map((r) => r.command)).toEqual([
			'CREATE',
			'INSERT',
			'UPDATE',
			'SELECT',
			'DROP'
		]);
		expect(out.results.map((r) => r.rowsAffected)).toEqual([null, 3, 2, null, null]);
		expect(out.results[3].rows).toEqual([[1], [3], [4]]);
	});

	it('returns SQL errors instead of throwing, and keeps working afterwards', async () => {
		const bad = await engines[dialect].exec('SELECT nope FROM books');
		expect(bad.ok).toBe(false);
		if (!bad.ok) expect(bad.error).toMatch(/nope/);
		expect(only(await engines[dialect].exec('SELECT 1 AS one')).rows).toEqual([[1]]);
	});

	it('keeps dates as ISO strings', async () => {
		const r = only(await engines[dialect].exec('SELECT joined_on FROM customers WHERE id = 1'));
		expect(r.rows[0][0]).toBe('2022-03-14');
		expect(r.columns[0].kind).toBe('date');
	});

	it('enforces foreign keys', async () => {
		const out = await engines[dialect].exec(
			"INSERT INTO orders (id, customer_id, ordered_on, status) VALUES (99, 999, '2024-01-01', 'pending')"
		);
		expect(out.ok).toBe(false);
	});

	it('reset restores the dataset after changes', async () => {
		const e = engines[dialect];
		await e.exec('DELETE FROM order_items');
		expect(only(await e.exec('SELECT COUNT(*) FROM order_items')).rows[0][0]).toBe(0);
		await e.reset(datasetScript(dialect));
		expect(only(await e.exec('SELECT COUNT(*) FROM order_items')).rows[0][0]).toBe(26);
	});
});

describe('both engines', () => {
	it('hold identical data in every table', async () => {
		for (const t of bookshop) {
			const sql = `SELECT * FROM ${t.name}`;
			const pg = only(await engines.postgres.exec(sql));
			const lite = only(await engines.sqlite.exec(sql));
			expect(compareResults(pg, lite, { names: true }), t.name).toBeNull();
		}
	});

	it('agree on a join with grouping', async () => {
		const sql = `SELECT c.name, COUNT(o.id) AS orders
			FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
			GROUP BY c.id, c.name ORDER BY orders DESC, c.name`;
		const pg = only(await engines.postgres.exec(sql));
		const lite = only(await engines.sqlite.exec(sql));
		expect(compareResults(pg, lite, { ordered: true })).toBeNull();
		expect(pg.rows.slice(0, 3)).toEqual([
			['Emma Schulz', 3],
			['Hannah Klein', 3],
			['Liam Turner', 3]
		]);
	});
});

describe('dialect notes hold in the real engines', () => {
	const first = async (d: Runnable, sql: string) => only(await engines[d].exec(sql)).rows;

	it('nullOrder: PostgreSQL sorts NULL first with DESC, SQLite last', async () => {
		const sql = 'SELECT price FROM books ORDER BY price DESC';
		expect((await first('postgres', sql))[0][0]).toBeNull();
		expect((await first('sqlite', sql)).at(-1)?.[0]).toBeNull();
	});

	it('nullSafeEqual: IS DISTINCT FROM counts NULL cities as different from Berlin', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			expect(
				await first(d, "SELECT COUNT(*) FROM customers WHERE city IS DISTINCT FROM 'Berlin'")
			).toEqual([[8]]);
			expect(await first(d, "SELECT COUNT(*) FROM customers WHERE city <> 'Berlin'")).toEqual([
				[6]
			]);
		}
		expect(
			await first('sqlite', "SELECT COUNT(*) FROM customers WHERE city IS NOT 'Berlin'")
		).toEqual([[8]]);
	});

	it('concatNull: || gives NULL, CONCAT skips NULL in both', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			expect(await first(d, "SELECT 'Paris' || NULL, CONCAT('Paris', NULL)")).toEqual([
				[null, 'Paris']
			]);
		}
	});

	it('castInt, roundFloat, textLength, leftChars: as the notes say', async () => {
		expect(await first('postgres', 'SELECT CAST(14.90 AS INTEGER)')).toEqual([[15]]);
		expect(await first('sqlite', 'SELECT CAST(14.90 AS INTEGER)')).toEqual([[14]]);
		expect(await first('postgres', 'SELECT ROUND(22.50 * 1.19, 2)')).toEqual([['26.78']]);
		expect(await first('sqlite', 'SELECT ROUND(22.50 * 1.19, 2)')).toEqual([[26.77]]);
		for (const d of ['postgres', 'sqlite'] as const)
			expect(await first(d, "SELECT LENGTH('Müller')")).toEqual([[6]]);
		expect(await first('postgres', "SELECT LEFT('Quiet Engines', 5)")).toEqual([['Quiet']]);
		expect((await engines.sqlite.exec("SELECT LEFT('Quiet Engines', 5)")).ok).toBe(false);
		expect(await first('sqlite', "SELECT SUBSTR('Quiet Engines', 1, 5)")).toEqual([['Quiet']]);
	});

	it('dateDiff and addDays: each form gives the days', async () => {
		expect(
			await first('postgres', "SELECT DATE '2025-01-01' - joined_on FROM customers WHERE id = 1")
		).toEqual([[1024]]);
		expect(
			await first(
				'sqlite',
				"SELECT julianday('2025-01-01') - julianday(joined_on) FROM customers WHERE id = 1"
			)
		).toEqual([[1024]]);
		expect(await first('postgres', 'SELECT ordered_on + 7 FROM orders WHERE id = 1')).toEqual([
			['2024-01-12']
		]);
		expect(await first('sqlite', 'SELECT ordered_on + 7 FROM orders WHERE id = 1')).toEqual([
			[2031]
		]);
	});

	it('bareColumns and aliasInHaving: PostgreSQL refuses, SQLite accepts', async () => {
		const bare = 'SELECT category_id, title FROM books GROUP BY category_id';
		const alias = 'SELECT author_id, COUNT(*) AS n FROM books GROUP BY author_id HAVING n >= 3';
		for (const sql of [bare, alias]) {
			expect((await engines.postgres.exec(sql)).ok, sql).toBe(false);
			expect((await engines.sqlite.exec(sql)).ok, sql).toBe(true);
		}
	});

	it('integerDivision: 7 / 2 is 3 in both', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			expect(await first(d, 'SELECT 7 / 2')).toEqual([[3]]);
		}
	});

	it('caseInsensitiveLike: LIKE is case-sensitive only in PostgreSQL', async () => {
		const sql = "SELECT COUNT(*) FROM books WHERE title LIKE '%glass%'";
		expect(await first('postgres', sql)).toEqual([[0]]);
		expect(await first('sqlite', sql)).toEqual([[2]]);
		expect(
			await first('postgres', "SELECT COUNT(*) FROM books WHERE title ILIKE '%glass%'")
		).toEqual([[2]]);
	});

	it('booleans: SQLite stores TRUE as 1', async () => {
		expect(await first('postgres', 'SELECT TRUE')).toEqual([[true]]);
		expect(await first('sqlite', 'SELECT TRUE')).toEqual([[1]]);
	});

	it('extractYear: each dialect form gives the same years', async () => {
		const pg = only(
			await engines.postgres.exec('SELECT EXTRACT(YEAR FROM ordered_on) FROM orders')
		);
		const lite = only(
			await engines.sqlite.exec("SELECT CAST(strftime('%Y', ordered_on) AS INTEGER) FROM orders")
		);
		expect(compareResults(pg, lite, { ordered: true })).toBeNull();
	});

	it('scalarSubqueryRows: error in PostgreSQL, first row in SQLite', async () => {
		const sql = 'SELECT title FROM books WHERE price = (SELECT price FROM books WHERE stock = 0)';
		expect((await engines.postgres.exec(sql)).ok).toBe(false);
		expect(await first('sqlite', sql)).toEqual([['A Map of Tea']]);
	});

	it('derivedAlias and inSubqueryLimit: both accepted by PostgreSQL and SQLite', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			expect(await first(d, 'SELECT COUNT(*) FROM (SELECT DISTINCT country FROM authors)')).toEqual(
				[[7]]
			);
			const limited = await first(
				d,
				'SELECT COUNT(*) FROM books WHERE id IN (SELECT book_id FROM order_items LIMIT 3)'
			);
			expect(limited[0][0]).toBeGreaterThan(0);
		}
	});

	it('setOpPrecedence: INTERSECT first in PostgreSQL, left to right in SQLite', async () => {
		const sql =
			"SELECT COUNT(*) FROM (SELECT country FROM authors UNION SELECT country FROM customers INTERSECT SELECT 'UK') AS t";
		expect(await first('postgres', sql)).toEqual([[7]]);
		expect(await first('sqlite', sql)).toEqual([[1]]);
	});

	it('setOpAll: EXCEPT ALL in PostgreSQL only', async () => {
		const sql = 'SELECT country FROM customers EXCEPT ALL SELECT country FROM authors';
		expect(await first('postgres', sql)).toHaveLength(7);
		expect((await engines.sqlite.exec(sql)).ok).toBe(false);
	});

	it('unionTypes: PostgreSQL rejects text UNION integer, SQLite mixes', async () => {
		const sql = 'SELECT name FROM authors UNION SELECT born_year FROM authors';
		expect((await engines.postgres.exec(sql)).ok).toBe(false);
		expect(await first('sqlite', sql)).toHaveLength(16);
	});

	it('stringAgg and fullJoin work as written', async () => {
		expect((await engines.postgres.exec("SELECT STRING_AGG(name, ', ') FROM categories")).ok).toBe(
			true
		);
		expect((await engines.sqlite.exec("SELECT GROUP_CONCAT(name, ', ') FROM categories")).ok).toBe(
			true
		);
		const full =
			'SELECT a.name, b.title FROM authors a FULL OUTER JOIN books b ON b.author_id = a.id';
		for (const d of ['postgres', 'sqlite'] as const)
			expect((await engines[d].exec(full)).ok).toBe(true);
	});
});

describe('textEquality note', () => {
	it("'berlin' does not match 'Berlin' in either engine", async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			const r = await engines[d].exec("SELECT COUNT(*) FROM customers WHERE city = 'berlin'");
			expect(r.ok && r.results[0].rows).toEqual([[0]]);
		}
	});
});

describe('changing data', () => {
	const fresh = async () => {
		for (const d of ['postgres', 'sqlite'] as const) await engines[d].reset(datasetScript(d));
	};
	const lastRows = async (d: 'postgres' | 'sqlite', sql: string) => {
		const r = await engines[d].exec(sql);
		if (!r.ok) throw new Error(`${d}: ${r.error}`);
		return r.results.at(-1)!;
	};

	it('upsert: ON CONFLICT … DO UPDATE in both engines', async () => {
		await fresh();
		const sql =
			"INSERT INTO categories (id, name) VALUES (1, 'Novels') ON CONFLICT (id) DO UPDATE SET name = excluded.name; SELECT name FROM categories WHERE id = 1";
		for (const d of ['postgres', 'sqlite'] as const)
			expect((await lastRows(d, sql)).rows).toEqual([['Novels']]);
		await fresh();
	});

	it('autoId: each syntax numbers new rows', async () => {
		const pg = await lastRows(
			'postgres',
			"CREATE TABLE t (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, x TEXT); INSERT INTO t (x) VALUES ('a'), ('b'); SELECT id FROM t"
		);
		const lite = await lastRows(
			'sqlite',
			"CREATE TABLE t (id INTEGER PRIMARY KEY, x TEXT); INSERT INTO t (x) VALUES ('a'), ('b'); SELECT id FROM t"
		);
		expect(pg.rows).toEqual([[1], [2]]);
		expect(lite.rows).toEqual([[1], [2]]);
		await fresh();
	});

	it('returning: both engines return the changed rows', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			const r = await lastRows(d, 'UPDATE books SET stock = 0 WHERE id = 3 RETURNING id, title');
			expect(r.rows).toEqual([[3, 'A Map of Tea']]);
		}
		await fresh();
	});

	it('updateFrom: UPDATE … FROM in both engines', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			const r = await lastRows(
				d,
				'CREATE TABLE deliveries (book_id INTEGER, quantity INTEGER); INSERT INTO deliveries VALUES (3, 10); UPDATE books SET stock = stock + d.quantity FROM deliveries d WHERE d.book_id = books.id; SELECT stock FROM books WHERE id = 3'
			);
			expect(r.rows).toEqual([[10]]);
			await fresh();
		}
	});

	it('updateCount: both engines count rows that keep their value', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			const r = await lastRows(d, 'UPDATE books SET stock = stock WHERE id < 4');
			expect(r.rowsAffected).toBe(3);
		}
		await fresh();
	});

	it('typeCheck: PostgreSQL rejects text in an integer column, SQLite stores it', async () => {
		expect((await engines.postgres.exec("UPDATE books SET stock = 'many' WHERE id = 1")).ok).toBe(
			false
		);
		const r = await lastRows(
			'sqlite',
			"UPDATE books SET stock = 'many' WHERE id = 1; SELECT stock FROM books WHERE id = 1"
		);
		expect(r.rows).toEqual([['many']]);
		await fresh();
	});
});

describe('creating tables', () => {
	const fresh = async () => {
		for (const d of ['postgres', 'sqlite'] as const) await engines[d].reset(datasetScript(d));
	};
	const ok = async (d: 'postgres' | 'sqlite', sql: string) => (await engines[d].exec(sql)).ok;

	it('typeNames: only SQLite accepts any type name', async () => {
		expect(await ok('postgres', 'CREATE TABLE w (a WIDGET)')).toBe(false);
		expect(await ok('sqlite', 'CREATE TABLE w (a WIDGET)')).toBe(true);
		await fresh();
	});

	it('varcharLength: SQLite ignores the length', async () => {
		const sql = "CREATE TABLE v (c VARCHAR(3)); INSERT INTO v VALUES ('abcd')";
		expect(await ok('postgres', sql)).toBe(false);
		expect(await ok('sqlite', sql)).toBe(true);
		await fresh();
	});

	it('inlineReferences: both engines enforce REFERENCES next to a column', async () => {
		const sql = 'CREATE TABLE x (book_id INTEGER REFERENCES books (id)); INSERT INTO x VALUES (99)';
		for (const d of ['postgres', 'sqlite'] as const) expect(await ok(d, sql)).toBe(false);
		await fresh();
	});

	it('foreignKeyCheck: SQLite checks only with the pragma on', async () => {
		const sql = 'CREATE TABLE y (book_id INTEGER REFERENCES books (id)); INSERT INTO y VALUES (99)';
		expect(await ok('sqlite', `PRAGMA foreign_keys = OFF; ${sql}`)).toBe(true);
		await engines.sqlite.exec('PRAGMA foreign_keys = ON');
		await fresh();
	});

	it('alterColumn: PostgreSQL changes a type, SQLite has no such statement', async () => {
		expect(await ok('postgres', 'ALTER TABLE books ALTER COLUMN stock TYPE BIGINT')).toBe(true);
		expect(await ok('sqlite', 'ALTER TABLE books ALTER COLUMN stock TYPE BIGINT')).toBe(false);
		expect(await ok('sqlite', 'ALTER TABLE books ADD COLUMN isbn TEXT UNIQUE')).toBe(false);
		// SQLite adds a CHECK to an existing table, but no other constraint
		expect(await ok('sqlite', 'ALTER TABLE books ADD CONSTRAINT stock_ok CHECK (stock >= 0)')).toBe(
			true
		);
		expect(await ok('sqlite', 'ALTER TABLE customers ADD UNIQUE (email)')).toBe(false);
		expect(await ok('postgres', 'ALTER TABLE customers ADD UNIQUE (email)')).toBe(true);
		await fresh();
	});
});

describe('indexes', () => {
	const fresh = async () => {
		for (const d of ['postgres', 'sqlite'] as const) await engines[d].reset(datasetScript(d));
	};
	/** Runs `before`, then the plan of `query` as one string: PostgreSQL's lines, SQLite's details. */
	const plan = async (d: 'postgres' | 'sqlite', before: string, query: string) => {
		const explain = d === 'postgres' ? 'EXPLAIN' : 'EXPLAIN QUERY PLAN';
		const out = await engines[d].exec(`${before}; ${explain} ${query}`);
		if (!out.ok) throw new Error(out.error);
		return out.results
			.at(-1)!
			.rows.map((row) => String(row.at(-1)))
			.join('\n');
	};

	it('explain: PostgreSQL and SQLite show their plans, SQLite with EXPLAIN QUERY PLAN', async () => {
		const q = 'SELECT * FROM books WHERE id = 7';
		expect(await plan('postgres', 'SELECT 1', q)).toMatch(/^Index Scan using books_pkey on books/);
		expect(await plan('sqlite', 'SELECT 1', q)).toBe(
			'SEARCH books USING INTEGER PRIMARY KEY (rowid=?)'
		);
		const bytecode = only(await engines.sqlite.exec('EXPLAIN SELECT * FROM books'));
		expect(bytecode.columns.map((c) => c.name)).toContain('opcode');
	});

	it('smallTablePlan: PostgreSQL reads the 16 books in full, SQLite uses the new index', async () => {
		const q = 'SELECT title, price FROM books WHERE price > 20';
		const create = 'CREATE INDEX books_price_idx ON books (price)';
		expect(await plan('postgres', create, q)).toMatch(/^Seq Scan on books/);
		expect(await plan('sqlite', create, q)).toBe(
			'SEARCH books USING INDEX books_price_idx (price>?)'
		);
		await fresh();
	});

	it('a reset forgets session settings such as enable_seqscan', async () => {
		await engines.postgres.exec('SET enable_seqscan = off');
		await engines.postgres.reset(datasetScript('postgres'));
		expect(only(await engines.postgres.exec('SHOW enable_seqscan')).rows).toEqual([['on']]);
	});

	it('listIndexes: primary key and UNIQUE indexes per catalog', async () => {
		const pg = only(
			await engines.postgres.exec(
				"SELECT indexname FROM pg_indexes WHERE tablename = 'customers' ORDER BY indexname"
			)
		);
		expect(pg.rows).toEqual([['customers_email_key'], ['customers_pkey']]);
		const lite = only(
			await engines.sqlite.exec(
				"SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'customers'"
			)
		);
		expect(lite.rows).toEqual([['sqlite_autoindex_customers_1', null]]);
	});

	it('foreignKeyIndex: neither engine indexes orders.customer_id by itself', async () => {
		const q = 'SELECT id FROM orders WHERE customer_id = 1';
		expect(await plan('postgres', 'SET enable_seqscan = off', q)).toMatch(
			/^Seq Scan on orders .*\n\s+Disabled: true/
		);
		expect(await plan('sqlite', 'SELECT 1', q)).toBe('SCAN orders');
		await fresh();
	});

	it('expressionIndex: an index on LOWER(email) serves WHERE LOWER(email) = …', async () => {
		const q = "SELECT id FROM customers WHERE LOWER(email) = 'mia.w@example.com'";
		const create = 'CREATE INDEX customers_email_lower_idx ON customers (LOWER(email))';
		expect(await plan('postgres', 'SET enable_seqscan = off', q)).toMatch(/Disabled: true/);
		expect(await plan('sqlite', 'SELECT 1', q)).toMatch(/^SCAN customers/);
		expect(await plan('postgres', create, q)).toMatch(
			/^Index Scan using customers_email_lower_idx/
		);
		expect(await plan('sqlite', create, q)).toMatch(
			/^SEARCH customers USING .*customers_email_lower_idx/
		);
		await fresh();
	});

	it('dropIndex: DROP INDEX takes only the name; MySQL’s ON table is a syntax error', async () => {
		for (const d of ['postgres', 'sqlite'] as const) {
			await engines[d].exec('CREATE INDEX books_price_idx ON books (price)');
			expect((await engines[d].exec('DROP INDEX books_price_idx ON books')).ok).toBe(false);
			expect((await engines[d].exec('DROP INDEX books_price_idx')).ok).toBe(true);
		}
		await fresh();
	});
});

describe('transactions', () => {
	const fresh = async () => {
		for (const d of ['postgres', 'sqlite'] as const) await engines[d].reset(datasetScript(d));
	};
	const stock = async (d: Runnable) =>
		only(await engines[d].exec('SELECT stock FROM books WHERE id = 7')).rows[0][0];
	/** Runs with continueOnError; returns each statement's command, or `!` + its error. */
	const steps = async (d: Runnable, sql: string) => {
		const out = await engines[d].exec(sql, { continueOnError: true });
		if (!out.ok) throw new Error(out.error);
		return { out, steps: out.results.map((r) => (r.error ? `!${r.error}` : r.command)) };
	};

	it.each(['postgres', 'sqlite'] as const)(
		'%s: without BEGIN every statement commits on its own, even if a later one fails',
		async (d) => {
			await fresh();
			const out = await engines[d].exec('UPDATE books SET stock = 99 WHERE id = 7; SELECT nope');
			expect(out.ok).toBe(false);
			expect(out.transaction).toBe('none');
			expect(await stock(d)).toBe(99);
		}
	);

	it.each(['postgres', 'sqlite'] as const)(
		'%s: BEGIN … ROLLBACK undoes, an open transaction is reported and sees its own changes',
		async (d) => {
			await fresh();
			const open = await engines[d].exec('BEGIN; UPDATE books SET stock = 99 WHERE id = 7');
			expect(open.transaction).toBe('open');
			expect(await stock(d)).toBe(99);
			const done = await engines[d].exec('ROLLBACK');
			expect(done.transaction).toBe('none');
			expect(await stock(d)).toBe(2);
			await engines[d].exec('BEGIN; UPDATE books SET stock = 99 WHERE id = 7; COMMIT');
			expect(await stock(d)).toBe(99);
		}
	);

	it('errorInTransaction: PostgreSQL aborts the whole transaction, SQLite only the statement', async () => {
		await fresh();
		const sql =
			'BEGIN; UPDATE books SET stock = 99 WHERE id = 7; INSERT INTO books SELECT * FROM books WHERE id = 7; SELECT stock FROM books WHERE id = 7; COMMIT';
		const pg = await steps('postgres', sql);
		expect(pg.steps).toEqual([
			'BEGIN',
			'UPDATE',
			expect.stringMatching(/^!duplicate key value violates unique constraint "books_pkey"/),
			expect.stringMatching(/^!current transaction is aborted/),
			'ROLLBACK'
		]);
		expect(await stock('postgres')).toBe(2);
		const lite = await steps('sqlite', sql);
		expect(lite.steps).toEqual([
			'BEGIN',
			'UPDATE',
			'!UNIQUE constraint failed: books.id',
			'SELECT',
			'COMMIT'
		]);
		expect(lite.out.ok && lite.out.results[3].rows).toEqual([[99]]);
		expect(await stock('sqlite')).toBe(99);
	});

	it('a failed transaction is reported as failed in PostgreSQL, as still open in SQLite', async () => {
		await fresh();
		const sql = 'BEGIN; INSERT INTO books SELECT * FROM books WHERE id = 7';
		expect((await engines.postgres.exec(sql)).transaction).toBe('failed');
		expect((await engines.sqlite.exec(sql)).transaction).toBe('open');
		for (const d of ['postgres', 'sqlite'] as const)
			expect((await engines[d].exec('ROLLBACK')).transaction).toBe('none');
	});

	it.each(['postgres', 'sqlite'] as const)(
		'%s: ROLLBACK TO SAVEPOINT undoes only what came after the savepoint, also after an error',
		async (d) => {
			await fresh();
			const { steps: s } = await steps(
				d,
				'BEGIN; UPDATE books SET stock = 99 WHERE id = 7; SAVEPOINT before_copy; INSERT INTO books SELECT * FROM books WHERE id = 7; ROLLBACK TO SAVEPOINT before_copy; COMMIT'
			);
			expect(s[3]).toMatch(/^!/);
			expect(s.slice(4)).toEqual(['ROLLBACK', 'COMMIT']);
			expect(await stock(d)).toBe(99);
		}
	);

	it('startTransaction: START TRANSACTION in PostgreSQL (and MySQL), not in SQLite; END works in both', async () => {
		await fresh();
		expect((await engines.postgres.exec('START TRANSACTION; END')).ok).toBe(true);
		const lite = await engines.sqlite.exec('START TRANSACTION');
		expect(lite.ok || lite.error).toMatch(/syntax error/);
		expect((await engines.sqlite.exec('BEGIN TRANSACTION; END')).ok).toBe(true);
	});

	it('strayCommands: PostgreSQL only warns about COMMIT without BEGIN or a second BEGIN, SQLite refuses', async () => {
		await fresh();
		expect((await engines.postgres.exec('COMMIT; BEGIN; BEGIN; ROLLBACK')).ok).toBe(true);
		const commit = await engines.sqlite.exec('COMMIT');
		expect(commit.ok || commit.error).toBe('cannot commit - no transaction is active');
		const begin = await engines.sqlite.exec('BEGIN; BEGIN');
		expect(begin.ok || begin.error).toBe('cannot start a transaction within a transaction');
		await engines.sqlite.exec('ROLLBACK');
	});

	it.each(['postgres', 'sqlite'] as const)(
		'transactionalDdl: %s rolls back a CREATE TABLE',
		async (d) => {
			await fresh();
			await engines[d].exec('BEGIN; CREATE TABLE gifts (id INTEGER PRIMARY KEY); ROLLBACK');
			expect((await engines[d].exec('SELECT * FROM gifts')).ok).toBe(false);
		}
	);
});

describe('transactions: isolation and locks', () => {
	it('isolationLevel: PostgreSQL defaults to READ COMMITTED; BEGIN IMMEDIATE works in SQLite', async () => {
		await engines.postgres.reset(datasetScript('postgres'));
		expect(only(await engines.postgres.exec('SHOW transaction_isolation')).rows).toEqual([
			['read committed']
		]);
		expect((await engines.postgres.exec('BEGIN ISOLATION LEVEL REPEATABLE READ; COMMIT')).ok).toBe(
			true
		);
		expect((await engines.sqlite.exec('BEGIN IMMEDIATE; COMMIT')).ok).toBe(true);
	});

	it('savepoints: PostgreSQL needs a transaction, in SQLite a savepoint starts one', async () => {
		const pg = await engines.postgres.exec('SAVEPOINT s');
		expect(pg.ok || pg.error).toMatch(/can only be used in transaction blocks/);
		const lite = await engines.sqlite.exec('SAVEPOINT s');
		expect(lite.transaction).toBe('open');
		await engines.sqlite.exec('RELEASE SAVEPOINT s');
	});

	it('selectForUpdate: PostgreSQL has FOR UPDATE, SQLite doesn’t', async () => {
		const q = 'SELECT stock FROM books WHERE id = 7 FOR UPDATE';
		expect((await engines.postgres.exec(`BEGIN; ${q}; COMMIT`)).ok).toBe(true);
		const lite = await engines.sqlite.exec(q);
		expect(lite.ok || lite.error).toMatch(/syntax error/);
	});
});
