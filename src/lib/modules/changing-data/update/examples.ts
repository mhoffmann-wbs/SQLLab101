// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (the table after the change and the number of changed rows must match; per-dialect
// snippets: each dialect's text on its own engine; MySQL's text has no engine). Every example runs
// after `setup`: a delivery of three books.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';

export const setup = String.raw`CREATE TABLE deliveries (book_id INTEGER, quantity INTEGER);
INSERT INTO deliveries (book_id, quantity) VALUES (3, 10), (7, 5), (12, 8)`;

export default {
	raise: 'UPDATE books SET price = ROUND(price * 1.1, 2) WHERE category_id = 2',
	delivery: {
		sql: String.raw`UPDATE books
SET stock = stock + d.quantity
FROM deliveries AS d
WHERE d.book_id = books.id`,
		mysql: String.raw`UPDATE books
JOIN deliveries AS d ON d.book_id = books.id
SET stock = stock + d.quantity`,
		features: ['updateFrom']
	}
} satisfies Record<string, SqlSnippet>;
