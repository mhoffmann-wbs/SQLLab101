// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	running:
		'SELECT order_id, book_id, quantity, SUM(quantity) OVER (ORDER BY order_id, book_id) AS copies_so_far FROM order_items'
} satisfies Record<string, string>;
