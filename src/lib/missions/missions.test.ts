// Every mission is playable: its reference queries reach every goal on both real engines, the
// start query doesn't, and the texts exist in both languages.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { langs } from '#lib/i18n/langs.ts';
import { chapters } from '#lib/modules/chapters.ts';
import { bookshop, datasetScript } from '#lib/sql/dataset/index.ts';
import { textFor } from '#lib/sql/dialects/snippet.ts';
import { createNodeEngine } from '#lib/sql/engines/node.ts';
import type { Engine, Runnable, StatementResult } from '#lib/sql/types.ts';
import { feedback, reachedGoals, type Expected } from './check.ts';
import { missions } from './index.ts';
import type { Mission } from './types.ts';

describe('mission definitions', () => {
	it('have unique ids, known chapters and unique goal ids', () => {
		expect(new Set(missions.map((m) => m.id)).size).toBe(missions.length);
		for (const m of missions) {
			expect(
				chapters.some((c) => c.id === m.chapter),
				m.id
			).toBe(true);
			expect(m.id.startsWith(`${m.chapter}-`), m.id).toBe(true);
			expect(m.goals.length, m.id).toBeGreaterThan(0);
			expect(new Set(m.goals.map((g) => g.id)).size, m.id).toBe(m.goals.length);
			expect(m.hints.length, m.id).toBeGreaterThan(0);
		}
	});

	it('have every text in every language', () => {
		for (const m of missions) {
			const texts = [m.title, m.story, m.success, ...m.hints, ...m.goals.map((g) => g.label)];
			for (const text of texts) for (const l of langs) expect(text[l]?.trim(), m.id).toBeTruthy();
		}
	});
});

const engines = {} as Record<Runnable, Engine>;
beforeAll(async () => {
	for (const d of ['postgres', 'sqlite'] as const) engines[d] = await createNodeEngine(d);
}, 30_000);
afterAll(async () => {
	for (const e of Object.values(engines)) await e.close();
});

async function run(dialect: Runnable, sql: string): Promise<StatementResult[]> {
	const outcome = await engines[dialect].exec(sql);
	if (!outcome.ok) throw new Error(`${dialect} rejected ${sql}: ${outcome.error}`);
	return outcome.results;
}

async function expectedFor(m: Mission, dialect: Runnable): Promise<Expected> {
	await engines[dialect].reset(datasetScript(dialect));
	const expected: Expected = {};
	for (const g of m.goals) [expected[g.id]] = await run(dialect, textFor(g.query, dialect));
	return expected;
}

describe.each(['postgres', 'sqlite'] as const)('missions on %s', (dialect) => {
	it.each(missions.map((m) => ({ id: m.id, m })))('$id', async ({ m }) => {
		const expected = await expectedFor(m, dialect);
		for (const g of m.goals) expect(expected[g.id].rows.length, g.id).toBeGreaterThan(0);

		// All reference queries as one script reach every goal.
		const script = m.goals.map((g) => textFor(g.query, dialect)).join(';\n');
		expect(reachedGoals(m.goals, await run(dialect, script), expected, dialect)).toEqual(
			m.goals.map((g) => g.id)
		);

		// The query in the editor at the start leaves at least one goal open, and so does a plain
		// look at any single table.
		const starters = [textFor(m.start, dialect), ...bookshop.map((t) => `SELECT * FROM ${t.name}`)];
		for (const sql of starters) {
			const reached = reachedGoals(m.goals, await run(dialect, sql), expected, dialect);
			expect(reached.length, sql).toBeLessThan(m.goals.length);
		}
	});
});

describe('feedback', () => {
	const m = missions.find((x) => x.id === 'filtering-reorder')!;
	const open = m.goals;
	let expected: Expected;
	beforeAll(async () => {
		expected = await expectedFor(m, 'postgres');
	});
	const fb = async (sql: string) =>
		feedback(open, await run('postgres', sql), expected, 'postgres');

	it('names the column count', async () => {
		expect(
			await fb('SELECT title FROM books WHERE stock > 0 ORDER BY stock LIMIT 3')
		).toMatchObject({ kind: 'columns', expected: 2, actual: 1 });
	});
	it('names the row count', async () => {
		expect(await fb('SELECT title, stock FROM books WHERE stock > 0 ORDER BY stock')).toMatchObject(
			{
				kind: 'rowCount',
				expected: 3,
				actual: 13
			}
		);
	});
	it('tells a wrong order from wrong rows', async () => {
		expect(
			await fb(
				"SELECT name, country FROM customers WHERE country IN ('Germany', 'UK') ORDER BY name DESC"
			)
		).toMatchObject({ kind: 'order', goal: { id: 'customers' } });
		expect(
			await fb("SELECT name, country FROM customers WHERE country IN ('Germany', 'Italy') LIMIT 3")
		).toMatchObject({ kind: 'rows' });
	});
	it('asks for the column names when only they differ', async () => {
		const m2 = missions.find((x) => x.id === 'select-price-list')!;
		const exp = await expectedFor(m2, 'sqlite');
		const results = await run('sqlite', 'SELECT title, price * 1.19 AS gross FROM books');
		expect(feedback(m2.goals, results, exp, 'sqlite')).toMatchObject({
			kind: 'columns',
			goal: { id: 'tax' },
			names: ['title', 'price_with_tax']
		});
	});
	it('says when there is no result set', async () => {
		expect(feedback(open, [], expected, 'postgres')).toEqual({ kind: 'noResult' });
	});
});
