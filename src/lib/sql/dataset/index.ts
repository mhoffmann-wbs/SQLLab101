import { bookshop } from './bookshop.ts';
import { buildScript } from './render.ts';
import type { Dialect } from '../types.ts';

export { bookshop };
export type { TableDef, ColumnDef, ColType } from './types.ts';
export { scaleOf } from './types.ts';

/** Script that loads the full bookshop database. (Chapter snapshots come later, see PLAN.md.) */
export function datasetScript(dialect: Dialect): string {
	return buildScript(bookshop, dialect);
}
