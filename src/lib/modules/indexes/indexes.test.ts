// Chapter 14 makes claims about plans, which only the real engines can confirm. Every SQL panel of the
// chapter (a PlanPanel in some module's panels.ts) runs on a fresh database in PostgreSQL and SQLite,
// and its last result must match what the content says. The annotated plan of the EXPLAIN lesson
// must be exactly what the engines print, and the race must count the same visits with and without
// its index.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { datasetScript } from '#lib/sql/dataset/index.ts';
import { textFor } from '#lib/sql/dialects/snippet.ts';
import { createNodeEngine } from '#lib/sql/engines/node.ts';
import type { Engine, Runnable } from '#lib/sql/types.ts';
import { printRows, type PlanPanel } from './panel.ts';
import { lineText, joinQuery, plans } from './explain/plans.ts';
import * as race from './how-indexes-work/panels.ts';

const runnables = ['postgres', 'sqlite'] as const;
const engines = {} as Record<Runnable, Engine>;

beforeAll(async () => {
	for (const d of runnables) engines[d] = await createNodeEngine(d);
}, 30_000);

afterAll(async () => {
	for (const e of Object.values(engines)) await e.close();
});

/** Runs `sql` on fresh data and returns its last result's rows. */
async function lastRows(d: Runnable, sql: string) {
	await engines[d].reset(datasetScript(d));
	const out = await engines[d].exec(sql);
	if (!out.ok) throw new Error(`${d}: ${out.error}\n${sql}`);
	return out.results.at(-1)!.rows;
}

const panelFiles = import.meta.glob<Record<string, unknown>>('./*/panels.ts', { eager: true });
const panels = Object.entries(panelFiles).flatMap(([path, mod]) =>
	Object.entries(mod)
		.filter((e): e is [string, PlanPanel] => typeof e[1] === 'object' && !!e[1] && 'expect' in e[1])
		.map(([name, panel]) => ({ name: `${path.split('/')[1]}#${name}`, panel }))
);

describe('chapter 14 panels', () => {
	it('finds panels in every module', () => {
		expect(new Set(panels.map((p) => p.name.split('#')[0]))).toEqual(
			new Set(['how-indexes-work', 'explain', 'choosing-indexes'])
		);
	});

	for (const { name, panel } of panels)
		for (const d of runnables)
			it(`${name} on ${d}`, async () => {
				const rows = await lastRows(d, textFor(panel.snippet, d));
				expect(printRows(rows)).toMatch(panel.expect[d]);
			});
});

describe('the annotated join plan', () => {
	for (const d of runnables)
		it(`is what ${d} prints`, async () => {
			const explain = d === 'postgres' ? 'EXPLAIN' : 'EXPLAIN QUERY PLAN';
			const rows = await lastRows(d, `${explain} ${joinQuery}`);
			expect(rows.map((r) => String(r.at(-1)))).toEqual(plans[d].map(lineText));
		});
});

describe('the race', () => {
	for (const d of runnables)
		it(`counts the same visits with and without the index on ${d}`, async () => {
			await engines[d].reset(datasetScript(d));
			const out = await engines[d].exec(
				`${race.raceBuild}; ${race.raceQuery}; ${race.raceIndex}; ${race.raceQuery}`
			);
			if (!out.ok) throw new Error(out.error);
			const counts = out.results.filter((r) => r.columns.length).map((r) => r.rows[0][0]);
			expect(counts).toEqual([race.raceCount, race.raceCount]);
		});
});
