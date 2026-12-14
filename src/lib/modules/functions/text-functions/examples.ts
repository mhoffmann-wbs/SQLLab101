// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	code: 'SELECT name, UPPER(SUBSTR(name, 1, 3)) AS code FROM authors',
	shortTitle: "SELECT title, REPLACE(title, 'The ', '') AS short_title FROM books",
	longest: 'SELECT title, LENGTH(title) AS letters FROM books ORDER BY letters DESC, id'
} satisfies Record<string, string>;
