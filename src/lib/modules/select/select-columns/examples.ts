// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	all: 'SELECT * FROM books',
	picked: 'SELECT title, price FROM books',
	reordered: 'SELECT price, title FROM books'
} satisfies Record<string, string>;
