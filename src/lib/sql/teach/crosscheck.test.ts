// The teaching engine is never the source of truth: every query it visualises must give the same
// result as the real engines. Covers the corpus and every module's examples.ts. For INSERT / UPDATE /
// DELETE, the table after the change and the number of rows changed must match (on a fresh copy).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compareResults, isOrdered } from '../compare.ts';
import { bookshop, datasetScript } from '../dataset/index.ts';
import { createNodeEngine } from '../engines/node.ts';
import { textFor, type SqlSnippet } from '../dialects/snippet.ts';
import type { Engine, Runnable } from '../types.ts';
import { corpus } from './corpus.ts';
import { isDml } from './ast.ts';
import { asStatementResult, runTeach } from './run.ts';

// Each module's examples.ts: `export default { name: 'SELECT …', … }`, imported by its content. An
// example can be a per-dialect snippet; each dialect's text is checked on that dialect's engine.
const moduleExamples = import.meta.glob<Record<string, SqlSnippet>>(
	'../../modules/*/*/examples.ts',
	{
		eager: true,
		import: 'default'
	}
);
const queries = [
	...corpus.map((sql) => ({ sql, from: 'corpus' })),
	...Object.entries(moduleExamples).flatMap(([path, list]) =>
		Object.entries(list).map(([name, sql]) => ({
			sql,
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
	it.each(queries.map((q) => ({ ...q, sql: textFor(q.sql, dialect) })))(
		'$sql ($from)',
		async ({ sql }) => {
			const run = runTeach(sql, { dialect, tables: bookshop });
			if (isDml(run.statement)) {
				const table =
					typeof run.statement.table === 'string' ? run.statement.table : run.statement.table.table;
				const real = await engines[dialect].exec(`${sql};\nSELECT * FROM ${table}`);
				await engines[dialect].reset(datasetScript(dialect));
				if (!real.ok) throw new Error(`${dialect} rejected the statement: ${real.error}`);
				expect(run.affected).toBe(real.results[0].rowsAffected);
				const after = real.results[1];
				const mismatch = compareResults(asStatementResult(run), after, { ordered: false });
				expect(
					mismatch,
					`${mismatch}: teach ${JSON.stringify(run.result.rows.slice(-3).map((r) => r.cells))} vs ${dialect} ${JSON.stringify(after.rows.slice(-3))}`
				).toBeNull();
				return;
			}
			const real = await engines[dialect].exec(sql);
			if (!real.ok) throw new Error(`${dialect} rejected the query: ${real.error}`);
			const teach = asStatementResult(run);
			const mismatch = compareResults(teach, real.results[0], {
				ordered: isOrdered(sql) || /\blimit\b/i.test(sql)
			});
			expect(
				mismatch,
				`${mismatch}: teach ${JSON.stringify(teach.rows.slice(0, 5))} vs ${dialect} ${JSON.stringify(real.results[0].rows.slice(0, 5))}`
			).toBeNull();
		}
	);
});
