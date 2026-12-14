// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (per-dialect snippets: each dialect's text on its own engine), so the visuals can never show a result the databases wouldn't give.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';

export default {
	right:
		'SELECT b.title, c.name AS category FROM books b RIGHT JOIN categories c ON c.id = b.category_id',
	full: {
		sql: 'SELECT b.title, c.name AS category FROM books b FULL JOIN categories c ON c.id = b.category_id',
		mysql:
			'SELECT b.title, c.name AS category FROM books b LEFT JOIN categories c ON c.id = b.category_id UNION SELECT b.title, c.name FROM books b RIGHT JOIN categories c ON c.id = b.category_id',
		features: ['fullJoin']
	}
} satisfies Record<string, SqlSnippet>;
