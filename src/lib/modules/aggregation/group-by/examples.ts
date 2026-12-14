// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	perCategory: 'SELECT category_id, COUNT(*) AS books FROM books GROUP BY category_id',
	perCountry:
		'SELECT country, COUNT(*) AS customers FROM customers GROUP BY country ORDER BY customers DESC, country',
	perStatus:
		'SELECT status, COUNT(*) AS orders, MIN(ordered_on) AS first FROM orders GROUP BY status'
} satisfies Record<string, string>;
