// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	firstThree: 'SELECT id, title FROM books ORDER BY id LIMIT 3',
	page2: 'SELECT id, title FROM books ORDER BY id LIMIT 3 OFFSET 3',
	unsorted: 'SELECT id, title FROM books LIMIT 3',
	priciest: 'SELECT title, price FROM books ORDER BY price DESC NULLS LAST, id LIMIT 3'
} satisfies Record<string, string>;
