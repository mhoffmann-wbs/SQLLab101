// The teaching engine is never the source of truth: every query it visualises must give the same
// result as the real engines. Covers the corpus and every module's examples.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compareResults, isOrdered } from '../compare.ts';
import { bookshop, datasetScript } from '../dataset/index.ts';
import { createNodeEngine } from '../engines/node.ts';
import { textFor, type SqlSnippet } from '../dialects/snippet.ts';
import type { Engine, Runnable } from '../types.ts';
import { corpus } from './corpus.ts';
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
			const real = await engines[dialect].exec(sql);
			if (!real.ok) throw new Error(`${dialect} rejected the query: ${real.error}`);
			const teach = asStatementResult(runTeach(sql, { dialect, tables: bookshop }));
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
