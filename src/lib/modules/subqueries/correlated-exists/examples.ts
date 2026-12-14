// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	aboveCategory:
		'SELECT b.title, b.price, b.category_id FROM books b WHERE b.price > (SELECT AVG(x.price) FROM books x WHERE x.category_id = b.category_id)',
	pending:
		"SELECT c.name FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.status = 'pending')"
} satisfies Record<string, string>;
