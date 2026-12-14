// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	perCategory:
		'SELECT title, category_id, price, AVG(price) OVER (PARTITION BY category_id) AS avg_cat FROM books'
} satisfies Record<string, string>;
