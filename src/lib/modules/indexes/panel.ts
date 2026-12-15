// SQL panels of chapter 14 (indexes). Their claims are about plans, which the teaching engine can't
// show, so each panel lists what the real engines must answer; `indexes.test.ts` runs every panel
// on a fresh database and checks it.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';
import type { Runnable } from '#lib/sql/types.ts';

export interface PlanPanel {
	snippet: SqlSnippet;
	/**
	 * Matched against the last result of the dialect's text, printed as one line per row with
	 * the cells joined by ' | ' (PostgreSQL's QUERY PLAN lines, SQLite's EXPLAIN QUERY PLAN rows).
	 */
	expect: Record<Runnable, RegExp>;
}

/** The text a plan panel's last result is matched against (see PlanPanel.expect). */
export function printRows(rows: unknown[][]): string {
	return rows.map((r) => r.map((c) => (c === null ? 'NULL' : String(c))).join(' | ')).join('\n');
}
