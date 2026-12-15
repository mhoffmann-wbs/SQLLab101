// The lesson: you place an order in a transaction (session A) while everyone else (session B) only
// looks. It ends with COMMIT or ROLLBACK, whichever you pick.
import type { Move, Scenario } from '../sessions.ts';
import { orderSteps } from './panels.ts';

export const probes = [
	'SELECT id, customer_id, status FROM orders WHERE id = 19',
	'SELECT order_id, book_id, quantity FROM order_items WHERE order_id = 19',
	'SELECT title, stock FROM books WHERE id = 7'
];

export const ends = ['COMMIT', 'ROLLBACK'] as const;

export function movesFor(end: (typeof ends)[number]): Move[] {
	return [
		{ who: 'A', sql: 'BEGIN' },
		...orderSteps.map((sql): Move => ({ who: 'A', sql })),
		{ who: 'A', sql: end }
	];
}

const same = (moves: Move[]) => ({ postgres: moves, sqlite: moves, mysql: moves });

export const scenarios: Scenario[] = ends.map((end) => ({
	id: end.toLowerCase(),
	moves: same(movesFor(end)),
	probes
}));
