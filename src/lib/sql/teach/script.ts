// Several statements in a row, e.g. a module's `setup` (CREATE TABLE …; INSERT …): each runs on the
// tables the one before left behind.
import type { TableDef } from '../dataset/types.ts';
import type { Dialect } from '../types.ts';
import { tokenize } from './lexer.ts';
import { runTeach } from './run.ts';

/** Splits a script into statements at the semicolons outside strings and quoted names. */
export function splitStatements(script: string): string[] {
	const parts: string[] = [];
	let start = 0;
	for (const t of tokenize(script)) {
		if (t.type === 'op' && t.value === ';') {
			parts.push(script.slice(start, t.start));
			start = t.end;
		}
	}
	parts.push(script.slice(start));
	return parts.map((p) => p.trim()).filter(Boolean);
}

/** The tables after running every statement of `script` (throws the first TeachError). */
export function applyScript(
	script: string,
	{ dialect, tables }: { dialect: Dialect; tables: TableDef[] }
): TableDef[] {
	let current = tables;
	for (const sql of splitStatements(script))
		current = runTeach(sql, { dialect, tables: current }).tables;
	return current;
}
