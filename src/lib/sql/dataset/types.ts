import type { Localized } from '#lib/i18n/langs.ts';
import type { Cell } from '../types.ts';

/** Abstract column types; `render.ts` maps them to each dialect. */
export type ColType = 'int' | 'text' | 'decimal' | 'date' | 'bool';

export interface ColumnDef {
	name: string;
	type: ColType;
	notNull?: boolean;
	unique?: boolean;
	/** Foreign key as 'table.column'. */
	references?: string;
	// The rest is only set for tables created with CREATE TABLE in the teaching engine.
	/** The type as written, e.g. 'VARCHAR(40)'. */
	declared?: string;
	/** decimal: digits after the point (default 2, the dataset's NUMERIC(10, 2)); undefined with `approx`. */
	scale?: number;
	/** decimal: a binary float (REAL, FLOAT, DOUBLE) or NUMERIC without a scale: stored unrounded. */
	approx?: boolean;
	/** decimal: NUMERIC(p, s): p digits in all. */
	precision?: number;
	/** text: VARCHAR(n) / CHAR(n). */
	length?: number;
	/** DEFAULT: the value a row gets when the column is left out. */
	default?: Cell;
	/** CHECK (…) on the column, as SQL text. */
	check?: string;
	/** Numbered automatically when left out (IDENTITY, SERIAL, AUTO_INCREMENT, AUTOINCREMENT). */
	auto?: boolean;
	/** PostgreSQL IDENTITY / SERIAL: the next number its sequence hands out (default 1). */
	nextValue?: number;
	/** GENERATED ALWAYS AS IDENTITY: PostgreSQL refuses a value you give. */
	always?: boolean;
	/** What deleting the referenced row does (default: refuse). */
	onDelete?: 'cascade' | 'set null';
}

export interface TableDef {
	name: string;
	description: Localized;
	/** Primary key column(s). */
	primaryKey: string[];
	columns: ColumnDef[];
	rows: Cell[][];
	/** UNIQUE (a, b) over several columns. */
	uniques?: string[][];
	/** Table-level CHECK (…) constraints, as SQL text. */
	checks?: string[];
	/**
	 * Constraints given a name with CONSTRAINT name: 'pk', 'unique:a,b', 'check:<text>' or 'fk:column'
	 * → the name. The others get each dialect's generated name.
	 */
	constraintNames?: Record<string, string>;
}

/** Digits after the point a decimal column keeps; undefined if it keeps every digit. */
export function scaleOf(c: ColumnDef): number | undefined {
	if (c.type !== 'decimal' || c.approx) return undefined;
	return c.scale ?? 2;
}
