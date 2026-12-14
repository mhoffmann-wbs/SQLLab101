// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	withAuthor: 'SELECT b.title, a.name AS author FROM books b JOIN authors a ON a.id = b.author_id',
	inCategory:
		"SELECT b.title, c.name AS category FROM books b JOIN categories c ON c.id = b.category_id WHERE c.name = 'Fiction'"
} satisfies Record<string, string>;
