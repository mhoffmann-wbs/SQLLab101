// The teaching engine is never the source of truth: every statement it visualises must give the same
// result as the real engines. Covers the corpus and every module's examples.ts. For INSERT / UPDATE /
// DELETE, the table after the change and the number of rows changed must match; for CREATE / ALTER
// TABLE the table afterwards (column names included); DROP TABLE must remove the table. Statements
// with a `setup` script (e.g. CREATE TABLE …) run after it, on the teaching engine and the real ones.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compareResults, isOrdered } from '../compare.ts';
import { bookshop, datasetScript } from '../dataset/index.ts';
import { createNodeEngine } from '../engines/node.ts';
import { textFor, type SqlSnippet } from '../dialects/snippet.ts';
import type { Engine, Runnable } from '../types.ts';
import { corpus, isCorpusCase } from './corpus.ts';
import { asStatementResult, runTeach } from './run.ts';
import { applyScript } from './script.ts';

// Each module's examples.ts: `export default { name: 'SELECT …', … }`, imported by its content, and
// optionally `export const setup = 'CREATE TABLE …'` that every example of the module runs after. An
// example can be a per-dialect snippet; each dialect's text is checked on that dialect's engine.
const moduleExamples = import.meta.glob<{
	default: Record<string, SqlSnippet>;
	setup?: SqlSnippet;
}>('../../modules/*/*/examples.ts', { eager: true });

interface Case {
	sql: SqlSnippet;
	setup?: SqlSnippet;
	only?: Runnable;
	from: string;
}
const cases: Case[] = [
	...corpus.map((c) => (isCorpusCase(c) ? { ...c, from: 'corpus' } : { sql: c, from: 'corpus' })),
	...Object.entries(moduleExamples).flatMap(([path, mod]) =>
		Object.entries(mod.default).map(([name, sql]) => ({
			sql,
			setup: mod.setup,
			from: `${path.replace('../../modules/', '').replace('/examples.ts', '')}#${name}`
		}))
	)
];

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

describe.each(['postgres', 'sqlite'] as const)('teaching engine vs %s', (dialect) => {
	it.each(
		cases
			.filter((c) => !c.only || c.only === dialect)
			.map((c) => ({
				...c,
				sql: textFor(c.sql, dialect),
				setup: c.setup && textFor(c.setup, dialect)
			}))
	)('$sql ($from)', async ({ sql, setup }) => {
		const engine = engines[dialect];
		const tables = setup ? applyScript(setup, { dialect, tables: bookshop }) : bookshop;
		const run = runTeach(sql, { dialect, tables });
		const prefix = setup ? `${setup};\n` : '';
		const changed = 'kind' in run.statement;
		const target = !('kind' in run.statement)
			? undefined
			: run.statement.kind === 'alter' && run.statement.action.kind === 'renameTable'
				? run.statement.action.to
				: run.statement.kind === 'update' || run.statement.kind === 'delete'
					? run.statement.table.table
					: run.statement.table;
		try {
			if (!changed) {
				const real = await engine.exec(prefix + sql);
				if (!real.ok) throw new Error(`${dialect} rejected the query: ${real.error}`);
				const last = real.results.at(-1)!;
				const mismatch = compareResults(asStatementResult(run), last, {
					ordered: isOrdered(sql) || /\blimit\b/i.test(sql)
				});
				expect(
					mismatch,
					`${mismatch}: teach ${JSON.stringify(run.result.rows.slice(0, 5).map((r) => r.cells))} vs ${dialect} ${JSON.stringify(last.rows.slice(0, 5))}`
				).toBeNull();
				return;
			}
			const real = await engine.exec(prefix + sql);
			if (!real.ok) throw new Error(`${dialect} rejected the statement: ${real.error}`);
			const own = real.results.at(-1)!;
			if (run.returned) {
				// RETURNING: the engines hand back rows instead of a count
				const back = compareResults(
					{
						command: 'RETURNING',
						columns: run.returned.columns.map((c) => ({ name: c.name, kind: c.kind })),
						rows: run.returned.rows.map((r) => r.cells),
						rowsAffected: null
					},
					own,
					{ ordered: false, names: true }
				);
				expect(
					back,
					`RETURNING ${back}: teach ${JSON.stringify(run.returned.rows.map((r) => r.cells))} vs ${dialect} ${JSON.stringify(own.rows)}`
				).toBeNull();
			} else if (run.affected !== undefined) expect(run.affected).toBe(own.rowsAffected);
			const after = await engine.exec(`SELECT * FROM ${target}`);
			if ('kind' in run.statement && run.statement.kind === 'drop') {
				expect(after.ok, `${target} should be gone`).toBe(false);
				return;
			}
			if (!after.ok) throw new Error(`${dialect}: ${after.error}`);
			const table = after.results[0];
			const mismatch = compareResults(asStatementResult(run), table, {
				ordered: false,
				names: true
			});
			expect(
				mismatch,
				`${mismatch}: teach ${JSON.stringify(run.result.columns.map((c) => c.name))} ${JSON.stringify(run.result.rows.slice(-3).map((r) => r.cells))} vs ${dialect} ${JSON.stringify(table.columns.map((c) => c.name))} ${JSON.stringify(table.rows.slice(-3))}`
			).toBeNull();
		} finally {
			if (changed || setup) await engine.reset(datasetScript(dialect));
		}
	});
});
