// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	ordered: 'SELECT name FROM customers WHERE id IN (SELECT customer_id FROM orders)'
} satisfies Record<string, string>;
