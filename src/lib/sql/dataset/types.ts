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
}

export interface TableDef {
	name: string;
	description: Localized;
	/** Primary key column(s). */
	primaryKey: string[];
	columns: ColumnDef[];
	rows: Cell[][];
}
