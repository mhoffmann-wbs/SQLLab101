// SQL for the SqlPanels in this module (not StepPlayer examples; the INSERTs fail on purpose).
export default {
	author: 'SELECT id, name, country FROM authors WHERE id = 1',
	booksOfAuthor: 'SELECT id, title, author_id FROM books WHERE author_id = 1',
	ghost: "INSERT INTO books (id, title, author_id, stock) VALUES (99, 'Ghost Story', 99, 1)",
	duplicate: "INSERT INTO books (id, title, author_id, stock) VALUES (1, 'Copycat', 1, 1)"
} satisfies Record<string, string>;
