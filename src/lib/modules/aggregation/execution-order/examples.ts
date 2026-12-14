// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	everything:
		'SELECT category_id, COUNT(*) AS n, ROUND(AVG(price), 2) AS avg_price FROM books WHERE stock > 0 GROUP BY category_id HAVING COUNT(*) >= 2 ORDER BY n DESC, category_id LIMIT 3'
} satisfies Record<string, string>;
