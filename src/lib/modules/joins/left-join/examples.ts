// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	allAuthors: 'SELECT a.name, b.title FROM authors a LEFT JOIN books b ON b.author_id = a.id',
	noBooks:
		'SELECT a.name FROM authors a LEFT JOIN books b ON b.author_id = a.id WHERE b.id IS NULL',
	perCategory:
		'SELECT c.name, COUNT(b.id) AS books FROM categories c LEFT JOIN books b ON b.category_id = c.id GROUP BY c.id, c.name'
} satisfies Record<string, string>;
