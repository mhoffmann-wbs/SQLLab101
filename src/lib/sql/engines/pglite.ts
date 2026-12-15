import { PGlite, type Results } from '@electric-sql/pglite';
import type { Cell, ColumnKind, Engine, ExecOutcome } from '../types.ts';
import { commandOf, errorMessage, isDml } from './util.ts';

// PostgreSQL type OIDs (pg_type) we map to column kinds.
const NUMBER_OIDS = new Set([20, 21, 23, 26, 700, 701, 1700]);
const DATE_OIDS = new Set([1082, 1083, 1114, 1184, 1266]);
const BOOL_OID = 16;

function kindOf(oid: number): ColumnKind {
	if (NUMBER_OIDS.has(oid)) return 'number';
	if (DATE_OIDS.has(oid)) return 'date';
	if (oid === BOOL_OID) return 'bool';
	return 'text';
}

// Keep dates and times as the strings PostgreSQL prints (psql shows '2024-01-05', not a JS Date).
const keepText = (value: string) => value;
const parsers = Object.fromEntries([...DATE_OIDS].map((oid) => [oid, keepText]));

/** PostgreSQL via PGlite (real Postgres compiled to wasm). Runs in the browser worker and in Node. */
export async function createPgliteEngine(): Promise<Engine> {
	const pg = new PGlite();
	await pg.waitReady;

	async function exec(sql: string): Promise<ExecOutcome> {
		const t0 = performance.now();
		try {
			const raw = (await pg.exec(sql, { rowMode: 'array', parsers })) as unknown as Results<
				Cell[]
			>[];
			const results = raw.map((r) => {
				const command = (r as { command?: string }).command?.toUpperCase() ?? commandOf(sql);
				return {
					command,
					columns: r.fields.map((f) => ({ name: f.name, kind: kindOf(f.dataTypeID) })),
					rows: r.rows.map((row) =>
						row.map((v) => (typeof v === 'bigint' ? Number(v) : v) as Cell)
					),
					rowsAffected:
						r.fields.length === 0 && isDml(command)
							? ((r as { rowCount?: number }).rowCount ?? 0)
							: null
				};
			});
			return { ok: true, results, ms: performance.now() - t0 };
		} catch (e) {
			// A failed statement leaves an implicit transaction aborted; roll it back so the next run works.
			await pg.exec('ROLLBACK').catch(() => {});
			return { ok: false, error: errorMessage(e), ms: performance.now() - t0 };
		}
	}

	return {
		dialect: 'postgres',
		exec,
		async reset(script) {
			// Much faster than starting a new PGlite instance (~1 s).
			// RESET ALL: session settings (e.g. SET enable_seqscan = off in chapter 14) must not
			// outlive the run that set them.
			await pg.exec('ROLLBACK').catch(() => {});
			await pg.exec('RESET ALL; DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
			await pg.exec(script);
		},
		async close() {
			await pg.close();
		}
	};
}
