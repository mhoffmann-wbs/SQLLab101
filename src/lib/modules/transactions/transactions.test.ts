// Chapter 15 makes claims about what each statement does inside and outside a transaction, which
// differs between the engines. Every SQL panel of the chapter (a TxPanel in some module's panels.ts)
// runs as the page runs it (fresh data, going on after errors) on PostgreSQL and SQLite, and each
// statement must do what the panel says. Every lesson scenario (a module's scenarios.ts) is replayed
// on both engines: what the model says a session sees must be what the engine shows after running
// that session's statements.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { datasetScript } from '#lib/sql/dataset/index.ts';
import { textFor } from '#lib/sql/dialects/snippet.ts';
import { createNodeEngine } from '#lib/sql/engines/node.ts';
import type { Engine, Runnable } from '#lib/sql/types.ts';
import { flows } from './errors-and-savepoints/flow.ts';
import { flowStatements } from './errors-and-savepoints/panels.ts';
import { summary, type TxPanel } from './panel.ts';
import { look, play, type Scenario, type Who } from './sessions.ts';

const runnables = ['postgres', 'sqlite'] as const;
const engines = {} as Record<Runnable, Engine>;

beforeAll(async () => {
	for (const d of runnables) engines[d] = await createNodeEngine(d);
}, 30_000);

afterAll(async () => {
	for (const e of Object.values(engines)) await e.close();
});

async function runFresh(d: Runnable, sql: string, continueOnError = false) {
	await engines[d].reset(datasetScript(d));
	const out = await engines[d].exec(sql, { continueOnError });
	if (!out.ok) throw new Error(`${d}: ${out.error}\n${sql}`);
	return out;
}

const modules = ['begin-commit-rollback', 'errors-and-savepoints', 'two-sessions'];

const panelFiles = import.meta.glob<Record<string, unknown>>('./*/panels.ts', { eager: true });
const panels = Object.entries(panelFiles).flatMap(([path, mod]) =>
	Object.entries(mod)
		.filter((e): e is [string, TxPanel] => typeof e[1] === 'object' && !!e[1] && 'expect' in e[1])
		.map(([name, panel]) => ({ name: `${path.split('/')[1]}#${name}`, panel }))
);

describe('chapter 15 panels', () => {
	it('finds panels in every module', () => {
		expect(new Set(panels.map((p) => p.name.split('#')[0]))).toEqual(new Set(modules));
	});

	for (const { name, panel } of panels)
		for (const d of runnables)
			it(`${name} on ${d}`, async () => {
				const out = await runFresh(d, textFor(panel.snippet, d), true);
				expect(out.ok && out.results.map(summary)).toEqual(
					panel.expect[d].map((e) => (typeof e === 'string' ? e : expect.stringMatching(e)))
				);
			});
});

const scenarioFiles = import.meta.glob<{ scenarios: Scenario[] }>('./*/scenarios.ts', {
	eager: true
});
const scenarios = Object.entries(scenarioFiles).flatMap(([path, mod]) =>
	mod.scenarios.map((s) => ({ name: `${path.split('/')[1]}#${s.id}`, s }))
);

describe('chapter 15 session scenarios', () => {
	it('exist', () => expect(scenarios.length).toBeGreaterThan(0));

	for (const { name, s } of scenarios)
		for (const d of runnables)
			it(`${name} on ${d}: every session sees what the engine shows`, async () => {
				const states = play(s.moves[d], d);
				for (const [i, state] of states.entries()) {
					const m = s.moves[d][i];
					for (const who of ['A', 'B'] as Who[]) {
						const script = state.scripts[who].join(';\n');
						for (const probe of s.probes) {
							const engine = await runFresh(d, script ? `${script};\n${probe}` : probe);
							const model = look(probe, state.views[who], d);
							expect(engine.ok && engine.results.at(-1)!.rows, `${i} ${who}: ${probe}`).toEqual(
								model.rows
							);
						}
					}
					// What the move itself returned, on the data its session saw before it.
					if (state.result || state.affected !== undefined) {
						const before = (i ? states[i - 1].scripts[m.who] : []).join(';\n');
						const engine = await runFresh(d, before ? `${before};\n${m.sql}` : m.sql);
						const last = engine.ok && engine.results.at(-1)!;
						if (state.result)
							expect(last && last.rows, `${i}: ${m.sql}`).toEqual(state.result.rows);
						else expect(last && last.rowsAffected, `${i}: ${m.sql}`).toBe(state.affected);
					}
				}
			});
});

describe('the transaction flow of the errors lesson', () => {
	for (const d of runnables)
		it(`is what ${d} does`, async () => {
			for (const [i, step] of flows[d].entries()) {
				const sql = flowStatements.slice(0, i + 1).join(';\n');
				await engines[d].reset(datasetScript(d));
				const out = await engines[d].exec(sql, { continueOnError: true });
				if (!out.ok) throw new Error(out.error);
				const last = out.results.at(-1)!;
				const status =
					last.error === undefined ? 'ok' : /aborted/.test(last.error) ? 'refused' : 'error';
				expect({ status, after: out.transaction }, `${d} ${i}`).toEqual(step);
			}
		});
});
