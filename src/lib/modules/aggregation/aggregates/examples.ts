// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	stats:
		'SELECT COUNT(*) AS books, SUM(stock) AS copies, MIN(price) AS cheapest, MAX(price) AS dearest FROM books',
	counts:
		'SELECT COUNT(*) AS all_rows, COUNT(price) AS with_price, COUNT(category_id) AS with_category FROM books',
	average: 'SELECT AVG(price) AS average, ROUND(AVG(price), 2) AS rounded FROM books'
} satisfies Record<string, string>;
