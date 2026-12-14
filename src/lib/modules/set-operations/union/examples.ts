// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	countries: 'SELECT country FROM authors UNION SELECT country FROM customers'
} satisfies Record<string, string>;
