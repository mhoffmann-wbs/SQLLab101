// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	aboveAverage: 'SELECT title, price FROM books WHERE price > (SELECT AVG(price) FROM books)'
} satisfies Record<string, string>;
