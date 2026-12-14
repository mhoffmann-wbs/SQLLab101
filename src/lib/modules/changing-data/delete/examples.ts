// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (the table after the change and the number of deleted rows must match).
export default {
	old: 'DELETE FROM books WHERE published_year < 2000'
} satisfies Record<string, string>;
