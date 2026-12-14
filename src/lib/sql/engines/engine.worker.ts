// The one Web Worker that hosts the real SQL engines. Each engine starts on its first request and
// is loaded with the bookshop dataset. Messages are answered in order per engine.
import initSqlJs from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { datasetScript } from '../dataset/index.ts';
import type { Engine, ExecOutcome, Runnable } from '../types.ts';
import { createPgliteEngine } from './pglite.ts';
import { createSqliteEngine } from './sqlite.ts';

export type WorkerRequest =
	| { id: number; type: 'exec'; dialect: Runnable; sql: string }
	| { id: number; type: 'reset'; dialect: Runnable };

export type WorkerResponse =
	| { id: number; type: 'exec'; outcome: ExecOutcome }
	| { id: number; type: 'reset' }
	| { id: number; type: 'error'; error: string };

const engines = new Map<Runnable, Promise<Engine>>();

function engine(dialect: Runnable): Promise<Engine> {
	let e = engines.get(dialect);
	if (!e) {
		e = (async () => {
			const created =
				dialect === 'postgres'
					? await createPgliteEngine()
					: await createSqliteEngine(() => initSqlJs({ locateFile: () => sqlWasmUrl }));
			await created.reset(datasetScript(dialect));
			return created;
		})();
		engines.set(dialect, e);
		e.catch(() => engines.delete(dialect));
	}
	return e;
}

// Serialise requests per engine so a reset never interleaves with a query.
const queues = new Map<Runnable, Promise<unknown>>();

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
	const req = event.data;
	const prev = queues.get(req.dialect) ?? Promise.resolve();
	const next = prev.then(async () => {
		try {
			const e = await engine(req.dialect);
			if (req.type === 'exec') {
				post({ id: req.id, type: 'exec', outcome: await e.exec(req.sql) });
			} else {
				await e.reset(datasetScript(req.dialect));
				post({ id: req.id, type: 'reset' });
			}
		} catch (err) {
			post({ id: req.id, type: 'error', error: err instanceof Error ? err.message : String(err) });
		}
	});
	queues.set(req.dialect, next);
};

function post(message: WorkerResponse) {
	self.postMessage(message);
}
