// SQL panels of chapter 15 (transactions). The content describes what each statement of a panel does
// (done, refused, rolled back), which differs between the engines and which the teaching engine can't
// show, so each panel lists its expected outcome per engine; `transactions.test.ts` runs every panel
// the way the page does (fresh data, going on after errors) and compares.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';
import type { Runnable, StatementResult } from '#lib/sql/types.ts';

export interface TxPanel {
	snippet: SqlSnippet;
	/** One entry per statement, as `summary()` prints it; a RegExp matches an engine's message. */
	expect: Record<Runnable, (string | RegExp)[]>;
}

/**
 * One statement's outcome as a line: `! message` for an error, the rows (cells joined with ' | ',
 * rows with ' / ') for a query, `COMMAND n` for a change, `COMMAND` for anything else.
 */
export function summary(r: StatementResult): string {
	if (r.error !== undefined) return `! ${r.error}`;
	if (r.columns.length)
		return r.rows
			.map((row) => row.map((c) => (c === null ? 'NULL' : String(c))).join(' | '))
			.join(' / ');
	return r.rowsAffected === null ? r.command : `${r.command} ${r.rowsAffected}`;
}
