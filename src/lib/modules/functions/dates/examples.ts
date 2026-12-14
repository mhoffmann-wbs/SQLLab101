// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (per-dialect snippets: each dialect's text on its own engine), so the visuals can never show a result the databases wouldn't give.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';

export default {
	month: {
		sql: 'SELECT id, ordered_on, EXTRACT(MONTH FROM ordered_on) AS month FROM orders',
		sqlite:
			"SELECT id, ordered_on, CAST(strftime('%m', ordered_on) AS INTEGER) AS month FROM orders",
		mysql: 'SELECT id, ordered_on, MONTH(ordered_on) AS month FROM orders',
		features: ['extractYear']
	},
	due: {
		sql: 'SELECT id, ordered_on, ordered_on + 7 AS due FROM orders',
		sqlite: "SELECT id, ordered_on, date(ordered_on, '+7 days') AS due FROM orders",
		mysql: 'SELECT id, ordered_on, DATE_ADD(ordered_on, INTERVAL 7 DAY) AS due FROM orders',
		features: ['addDays']
	},
	days: {
		sql: "SELECT name, joined_on, DATE '2025-01-01' - joined_on AS days FROM customers",
		sqlite:
			"SELECT name, joined_on, CAST(julianday('2025-01-01') - julianday(joined_on) AS INTEGER) AS days FROM customers",
		mysql: "SELECT name, joined_on, DATEDIFF('2025-01-01', joined_on) AS days FROM customers",
		features: ['dateDiff']
	}
} satisfies Record<string, SqlSnippet>;
