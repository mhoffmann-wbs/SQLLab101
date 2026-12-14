// Checking your results against a mission's goals. Pure functions, used by the mission page and the tests.
import { compareResults, isOrdered } from '#lib/sql/compare.ts';
import { textFor } from '#lib/sql/dialects/snippet.ts';
import type { Runnable, StatementResult } from '#lib/sql/types.ts';
import type { Goal } from './types.ts';

/** The goal's reference result per goal id, computed on a fresh database of one engine. */
export type Expected = Record<string, StatementResult>;

function matches(goal: Goal, actual: StatementResult, expected: StatementResult, on: Runnable) {
	return compareResults(actual, expected, {
		ordered: isOrdered(textFor(goal.query, on)),
		names: goal.names
	});
}

/** Ids of the goals that any of `results` reaches. */
export function reachedGoals(
	goals: Goal[],
	results: StatementResult[],
	expected: Expected,
	on: Runnable
): string[] {
	const sets = results.filter((r) => r.columns.length > 0);
	return goals
		.filter((g) => expected[g.id] && sets.some((r) => matches(g, r, expected[g.id], on) === null))
		.map((g) => g.id);
}

export type Feedback =
	| { kind: 'noResult' }
	| { kind: 'columns'; goal: Goal; expected: number; actual: number; names?: string[] }
	| { kind: 'rowCount'; goal: Goal; expected: number; actual: number }
	| { kind: 'order'; goal: Goal }
	| { kind: 'rows'; goal: Goal };

/**
 * Why your last result reaches none of the open goals, for the goal it comes closest to (by values:
 * only the order or the column names wrong, then the same number of rows, then the same number of
 * columns; ties go to the first open goal).
 */
export function feedback(
	open: Goal[],
	results: StatementResult[],
	expected: Expected,
	on: Runnable
): Feedback | null {
	const result = results.filter((r) => r.columns.length > 0).at(-1);
	if (!result) return { kind: 'noResult' };
	const RANK = { same: 0, rows: 1, rowCount: 2, columns: 3 } as const;
	const closest = open
		.filter((g) => expected[g.id])
		.map((g, i) => ({ g, i, m: compareResults(result, expected[g.id]) ?? ('same' as const) }))
		.sort((a, b) => RANK[a.m] - RANK[b.m] || a.i - b.i)[0];
	if (!closest) return null;
	const { g: goal, m } = closest;
	const exp = expected[goal.id];
	const names = goal.names ? exp.columns.map((c) => c.name) : undefined;
	if (m === 'same') {
		const sameNames = compareResults(result, exp, { names: goal.names }) === null;
		if (!sameNames)
			return {
				kind: 'columns',
				goal,
				expected: exp.columns.length,
				actual: result.columns.length,
				names
			};
		return matches(goal, result, exp, on) === 'rows' ? { kind: 'order', goal } : null;
	}
	if (m === 'columns')
		return {
			kind: 'columns',
			goal,
			expected: exp.columns.length,
			actual: result.columns.length,
			names
		};
	if (m === 'rowCount')
		return { kind: 'rowCount', goal, expected: exp.rows.length, actual: result.rows.length };
	return { kind: 'rows', goal };
}
