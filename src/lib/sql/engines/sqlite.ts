import type { Database, SqlJsStatic } from 'sql.js';
import type { Cell, Engine, ExecOutcome, StatementResult } from '../types.ts';
import { commandOf, errorMessage, isDml, kindFromValues } from './util.ts';

/**
 * SQLite via sql.js. `init` loads the sql.js module; the browser worker passes one that locates the
 * wasm file through Vite, Node tests pass plain `initSqlJs()`.
 */
export async function createSqliteEngine(init: () => Promise<SqlJsStatic>): Promise<Engine> {
	const SQL = await init();
	let db: Database = new SQL.Database();
	db.run('PRAGMA foreign_keys = ON');

	async function exec(sql: string): Promise<ExecOutcome> {
		const t0 = performance.now();
		const results: StatementResult[] = [];
		try {
			// One statement at a time, so each one reports its own columns and changed-row count.
			for (const stmt of db.iterateStatements(sql)) {
				const command = commandOf(stmt.getSQL());
				const names = stmt.getColumnNames();
				const rows: Cell[][] = [];
				while (stmt.step()) rows.push(stmt.get() as Cell[]);
				stmt.free();
				results.push({
					command,
					columns: names.map((name, i) => ({ name, kind: kindFromValues(rows.map((r) => r[i])) })),
					rows,
					rowsAffected: names.length === 0 && isDml(command) ? db.getRowsModified() : null
				});
			}
			return { ok: true, results, ms: performance.now() - t0 };
		} catch (e) {
			return { ok: false, error: errorMessage(e), ms: performance.now() - t0 };
		}
	}

	return {
		dialect: 'sqlite',
		exec,
		async reset(script) {
			db.close();
			db = new SQL.Database();
			db.run('PRAGMA foreign_keys = ON');
			db.exec(script);
		},
		async close() {
			db.close();
		}
	};
}
