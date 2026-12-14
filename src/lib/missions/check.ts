// Checking your results against a mission's goals. Pure functions, used by the mission page and the tests.
import { compareResults, isOrdered } from '#lib/sql/compare.ts';
import { textFor } from '#lib/sql/dialects/snippet.ts';
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';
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

export function isStateGoal(goal: Goal): boolean {
	return goal.change !== undefined;
}

/**
 * The script whose last result set is the goal's reference result, run on a fresh database: the
 * goal's query, after the changes of every state goal up to this one for a state goal.
 */
export function referenceScript(goals: Goal[], goal: Goal, on: Runnable): string {
	if (!goal.change) return textFor(goal.query, on);
	const changes = goals
		.slice(0, goals.indexOf(goal) + 1)
		.filter((g) => g.change)
		.map((g) => textFor(g.change!, on).trim().replace(/;$/, ''));
	return [...changes, textFor(goal.query, on)].join(';\n');
}

/** The solution to show for a goal: its change for a state goal, else its query. */
export function solutionOf(goal: Goal): SqlSnippet {
	return goal.change ?? goal.query;
}

/** Ids of the (result) goals that any of `results` reaches. State goals are checked by `reachedStates`. */
export function reachedGoals(
	goals: Goal[],
	results: StatementResult[],
	expected: Expected,
	on: Runnable
): string[] {
	const sets = results.filter((r) => r.columns.length > 0);
	return goals
		.filter(
			(g) =>
				!isStateGoal(g) &&
				expected[g.id] &&
				sets.some((r) => matches(g, r, expected[g.id], on) === null)
		)
		.map((g) => g.id);
}

/**
 * Ids of the state goals whose check query, run on your database (`checks`: its result per goal
 * id), gives the reference result.
 */
export function reachedStates(
	goals: Goal[],
	checks: Record<string, StatementResult | undefined>,
	expected: Expected,
	on: Runnable
): string[] {
	return goals
		.filter((g) => {
			const check = checks[g.id];
			return (
				isStateGoal(g) && expected[g.id] && check && matches(g, check, expected[g.id], on) === null
			);
		})
		.map((g) => g.id);
}

export type Feedback =
	| { kind: 'noResult' }
	| { kind: 'columns'; goal: Goal; expected: number; actual: number; names?: string[] }
	| { kind: 'rowCount'; goal: Goal; expected: number; actual: number }
	| { kind: 'order'; goal: Goal }
	| { kind: 'rows'; goal: Goal }
	/** An open state goal: your change didn't reach it (`changed`), or you changed nothing. */
	| { kind: 'state'; goal: Goal; changed: boolean };

/** Whether a run changed data (INSERT/UPDATE/DELETE that hit rows) or tables (DDL). */
export function changesData(results: StatementResult[]): boolean {
	return results.some((r) => (r.rowsAffected ?? 0) > 0 || /^(CREATE|DROP|ALTER)\b/.test(r.command));
}

/**
 * Why your last run reaches none of the open goals. After a change, for the first open state goal.
 * Else for the result goal your last result comes closest to (by values: only the order or the
 * column names wrong, then the same number of rows, then the same number of columns; ties go to
 * the first open goal).
 */
export function feedback(
	openGoals: Goal[],
	results: StatementResult[],
	expected: Expected,
	on: Runnable
): Feedback | null {
	const state = openGoals.find(isStateGoal);
	const changed = changesData(results);
	if (state && changed) return { kind: 'state', goal: state, changed };
	const open = openGoals.filter((g) => !isStateGoal(g));
	const result = results.filter((r) => r.columns.length > 0).at(-1);
	if (state && (!open.length || !result)) return { kind: 'state', goal: state, changed };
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
