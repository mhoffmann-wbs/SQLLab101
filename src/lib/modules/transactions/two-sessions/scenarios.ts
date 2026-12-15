// The two-sessions lesson: three scenarios around the last two copies of Bread and Time (book 7).
// What each session sees comes from the session model and is checked against the engines; who has
// to wait (PostgreSQL and MySQL lock the row) or is refused (SQLite locks the whole database for
// writing) is written into the scenarios, so they differ per dialect.
import type { Move, Scenario } from '../sessions.ts';

export const probes = ['SELECT title, stock FROM books WHERE id = 7'];

const look = 'SELECT stock FROM books WHERE id = 7';
const A = (sql: string, extra: Partial<Move> = {}): Move => ({ who: 'A', sql, ...extra });
const B = (sql: string, extra: Partial<Move> = {}): Move => ({ who: 'B', sql, ...extra });

/** Session B can't see what A hasn't committed. */
const hidden: Move[] = [
	A('BEGIN'),
	A('UPDATE books SET stock = stock - 1 WHERE id = 7'),
	A(look),
	B(look),
	A('COMMIT'),
	B(look)
];

/** Both read 2, both write 2 - 1: two copies sold, one taken from stock. */
const setOne = 'UPDATE books SET stock = 1 WHERE id = 7';
const lostRowLocks: Move[] = [
	A('BEGIN'),
	A(look),
	B('BEGIN'),
	B(look),
	A(setOne),
	B(setOne, { waits: true }),
	A('COMMIT'),
	B(setOne, { resumes: true }),
	B('COMMIT')
];
const lostSqlite: Move[] = [
	A('BEGIN'),
	A(look),
	B('BEGIN'),
	B(look),
	A(setOne),
	B(setOne, { locked: true }),
	B('ROLLBACK'),
	A('COMMIT'),
	B('BEGIN'),
	B(look),
	B('UPDATE books SET stock = 0 WHERE id = 7'),
	B('COMMIT')
];

/** The database computes the new stock itself, on the latest committed value. */
const minusOne = 'UPDATE books SET stock = stock - 1 WHERE id = 7';
const atomicRowLocks: Move[] = [
	A('BEGIN'),
	A(minusOne),
	B('BEGIN'),
	B(minusOne, { waits: true }),
	A('COMMIT'),
	B(minusOne, { resumes: true }),
	B('COMMIT')
];
const atomicSqlite: Move[] = [
	A('BEGIN'),
	A(minusOne),
	B('BEGIN'),
	B(minusOne, { locked: true }),
	B('ROLLBACK'),
	A('COMMIT'),
	B(minusOne)
];

export const scenarios: Scenario[] = [
	{ id: 'hidden', moves: { postgres: hidden, mysql: hidden, sqlite: hidden }, probes },
	{
		id: 'lost',
		moves: { postgres: lostRowLocks, mysql: lostRowLocks, sqlite: lostSqlite },
		probes
	},
	{
		id: 'atomic',
		moves: { postgres: atomicRowLocks, mysql: atomicRowLocks, sqlite: atomicSqlite },
		probes
	}
];
