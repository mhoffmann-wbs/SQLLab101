// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	newest:
		'SELECT title, published_year, ROW_NUMBER() OVER (ORDER BY published_year DESC, id) AS n, RANK() OVER (ORDER BY published_year DESC) AS r, DENSE_RANK() OVER (ORDER BY published_year DESC) AS d FROM books'
} satisfies Record<string, string>;
