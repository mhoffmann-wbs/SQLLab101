// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (per-dialect snippets: each dialect's text on its own engine), so the visuals can never show a result the databases wouldn't give.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';

export default {
	gross: 'SELECT title, price, ROUND(price * 1.19, 2) AS gross FROM books',
	boxes: 'SELECT title, stock, stock / 4 AS boxes, stock / 4.0 AS exact FROM books',
	whole: {
		sql: 'SELECT title, price, CAST(price AS INTEGER) AS whole FROM books',
		mysql: 'SELECT title, price, CAST(price AS SIGNED) AS whole FROM books',
		features: ['castInt']
	}
} satisfies Record<string, SqlSnippet>;
