// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	previous:
		'SELECT customer_id, id, ordered_on, LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS previous FROM orders'
} satisfies Record<string, string>;
