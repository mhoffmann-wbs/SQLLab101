// Missions: a short story, goals checked against the results of your queries, progressive hints.
// UI-free; `missions.test.ts` plays every reference query on both real engines.
import type { Localized } from '#lib/i18n/langs.ts';
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';

/**
 * A goal is reached when one of your result sets matches the result of `query` on the same engine
 * and a fresh database. Rows are compared in order only if `query` sorts its result (ORDER BY);
 * columns by number, or also by name with `names`. `query` is also the goal's reference solution.
 */
export interface Goal {
	id: string;
	label: Localized;
	query: SqlSnippet;
	names?: boolean;
}

export interface Mission {
	/** Unique and stable (progress is stored under it): '<chapter>-<slug>'. */
	id: string;
	chapter: string;
	title: Localized;
	/** Paragraphs separated by a blank line; `code` and **bold** are allowed (see ui/RichText). */
	story: Localized;
	goals: Goal[];
	/** Shown one at a time, from a nudge to nearly the answer. */
	hints: Localized[];
	success: Localized;
	/** The query in the editor when the mission opens. */
	start: SqlSnippet;
}
