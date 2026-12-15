// What each statement of the lesson does to the transaction, per engine. MySQL behaves like SQLite
// here (it undoes only the failed statement). transactions.test.ts checks both against the engines.
import type { Runnable, TxState } from '#lib/sql/types.ts';

/** ok: ran; error: failed itself; refused: not run because the transaction had failed. */
export type Status = 'ok' | 'error' | 'refused';

export const flows: Record<Runnable, { status: Status; after: TxState }[]> = {
	postgres: [
		{ status: 'ok', after: 'open' },
		{ status: 'ok', after: 'open' },
		{ status: 'error', after: 'failed' },
		{ status: 'refused', after: 'failed' },
		{ status: 'ok', after: 'none' }
	],
	sqlite: [
		{ status: 'ok', after: 'open' },
		{ status: 'ok', after: 'open' },
		{ status: 'error', after: 'open' },
		{ status: 'ok', after: 'open' },
		{ status: 'ok', after: 'none' }
	]
};
