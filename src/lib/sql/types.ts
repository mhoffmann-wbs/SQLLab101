// Shared types of the SQL layer. UI-free: used by the engines, the worker, tests and components.

export const dialects = ['postgres', 'sqlite', 'mysql'] as const;
export type Dialect = (typeof dialects)[number];
/** Dialects with a real engine in the browser. MySQL is shown as syntax + notes only. */
export type Runnable = 'postgres' | 'sqlite';

/**
 * Separate databases in the browser, so changes made in one place never leak into another:
 * the SQL panels in the modules, the mission you are playing, and the sandbox. `scratch` is for
 * runs that start from the original data every time (examples that change data, reference
 * solutions of missions).
 */
export type DbName = 'lessons' | 'mission' | 'sandbox' | 'scratch';

export const dialectNames: Record<Dialect, string> = {
	postgres: 'PostgreSQL',
	sqlite: 'SQLite',
	mysql: 'MySQL'
};

export function isDialect(value: unknown): value is Dialect {
	return (dialects as readonly unknown[]).includes(value);
}

/** One value in a result row, after the engine adapters normalised it. Dates stay ISO strings. */
export type Cell = string | number | boolean | null;

export type ColumnKind = 'number' | 'text' | 'bool' | 'date' | 'other';

export interface Column {
	name: string;
	kind: ColumnKind;
}

/** The outcome of one statement in a script. */
export interface StatementResult {
	/** First keyword(s) of the statement in upper case, e.g. 'SELECT', 'UPDATE', 'CREATE'. */
	command: string;
	/** Empty for statements that return no rows (DDL, plain DML). */
	columns: Column[];
	rows: Cell[][];
	/** Rows changed by INSERT/UPDATE/DELETE; null for other statements. */
	rowsAffected: number | null;
}

export type ExecOutcome =
	{ ok: true; results: StatementResult[]; ms: number } | { ok: false; error: string; ms: number };

export interface Engine {
	readonly dialect: Runnable;
	/** Runs one or more statements. Never throws for SQL errors; they come back as `ok: false`. */
	exec(sql: string): Promise<ExecOutcome>;
	/** Drops everything and runs `script` (e.g. the dataset) on an empty database. */
	reset(script: string): Promise<void>;
	close(): Promise<void>;
}
