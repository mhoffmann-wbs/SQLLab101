// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	prolific:
		'SELECT author_id, COUNT(*) AS books FROM books GROUP BY author_id HAVING COUNT(*) >= 3',
	whereAndHaving:
		'SELECT author_id, SUM(stock) AS copies FROM books WHERE stock > 0 GROUP BY author_id HAVING SUM(stock) > 10'
} satisfies Record<string, string>;
