// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	both: 'SELECT country FROM authors INTERSECT SELECT country FROM customers',
	onlyCustomers: 'SELECT country FROM customers EXCEPT SELECT country FROM authors'
} satisfies Record<string, string>;
