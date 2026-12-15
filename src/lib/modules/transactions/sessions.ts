// Two sessions on one database, step by step, for the lessons of chapter 15. The browser engines have
// only one connection each, so this model plays the statements on the teaching engine instead: a
// session sees the committed data plus its own uncommitted statements, COMMIT adds those to the
// committed data, ROLLBACK drops them. That is what every dialect guarantees (no one sees changes
// that aren't committed). What the model doesn't decide is locking: a move marked `waits` (another
// session holds the row) or `locked` (SQLite: another session is writing) is shown, but has no
// effect; the scenario then repeats the statement where it goes through.
// `transactions.test.ts` replays every session's statements on PGlite and SQLite and compares.
import { bookshop } from '#lib/sql/dataset/index.ts';
import type { TableDef } from '#lib/sql/dataset/types.ts';
import { applyScript } from '#lib/sql/teach/script.ts';
import { runTeach } from '#lib/sql/teach/run.ts';
import type { Cell, Dialect } from '#lib/sql/types.ts';

export type Who = 'A' | 'B';

export interface Move {
	who: Who;
	/** One statement. */
	sql: string;
	/** Blocked behind another session's lock: shown as waiting, no effect. */
	waits?: boolean;
	/** Refused because another session is writing (SQLite's "database is locked"), no effect. */
	locked?: boolean;
	/** The statement that waited before goes through now. */
	resumes?: boolean;
}

/**
 * A lesson's script per dialect (they differ where locking does), and the queries its pictures show
 * for each session; `transactions.test.ts` replays both on the real engines.
 */
export interface Scenario {
	id: string;
	moves: Record<Dialect, Move[]>;
	probes: string[];
}

export interface Shown {
	columns: string[];
	rows: Cell[][];
}

export interface MoveState {
	/** What the move returned: rows for a query, a count for a change. */
	result?: Shown;
	affected?: number;
	/** Which sessions have a transaction open after the move. */
	open: Record<Who, boolean>;
	/** The statements that make up what each session sees after the move: committed, then its own. */
	scripts: Record<Who, string[]>;
	/** The tables each session sees after the move. */
	views: Record<Who, TableDef[]>;
}

const keyword = (sql: string) => /^\s*([A-Za-z]+)/.exec(sql)?.[1].toUpperCase() ?? '';

/** Plays `moves` in order and returns the state after each one. */
export function play(moves: Move[], dialect: Dialect, start: TableDef[] = bookshop): MoveState[] {
	/** Every committed change, in commit order. */
	let committed: string[] = [];
	const pending: Record<Who, string[] | null> = { A: null, B: null };
	const scriptOf = (w: Who) => [...committed, ...(pending[w] ?? [])];
	const tablesOf = (script: string[]) =>
		script.length ? applyScript(script.join(';\n'), { dialect, tables: start }) : start;

	return moves.map((m) => {
		const state: Partial<MoveState> = {};
		const kw = keyword(m.sql);
		if (m.waits || m.locked) {
			// No effect.
		} else if (kw === 'BEGIN' || kw === 'START') pending[m.who] = [];
		else if (kw === 'COMMIT' || kw === 'END') {
			committed = scriptOf(m.who);
			pending[m.who] = null;
		} else if (kw === 'ROLLBACK') pending[m.who] = null;
		else {
			const run = runTeach(m.sql, { dialect, tables: tablesOf(scriptOf(m.who)) });
			if (run.affected !== undefined) {
				state.affected = run.affected;
				if (pending[m.who]) pending[m.who]!.push(m.sql);
				else committed = [...committed, m.sql];
			} else
				state.result = {
					columns: run.result.columns.map((c) => c.name),
					rows: run.result.rows.map((r) => r.cells)
				};
		}
		const scripts = { A: scriptOf('A'), B: scriptOf('B') };
		return {
			...state,
			open: { A: pending.A !== null, B: pending.B !== null },
			scripts,
			views: { A: tablesOf(scripts.A), B: tablesOf(scripts.B) }
		};
	});
}

/** The rows of `query` on the given tables (e.g. a session's view). */
export function look(query: string, tables: TableDef[], dialect: Dialect): Shown {
	const run = runTeach(query, { dialect, tables });
	return {
		columns: run.result.columns.map((c) => c.name),
		rows: run.result.rows.map((r) => r.cells)
	};
}
