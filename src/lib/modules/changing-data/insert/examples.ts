// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (for INSERT: the table afterwards and the number of rows added; with RETURNING the rows
// handed back). Every example runs after `setup`: a wishlist whose ids each dialect numbers in its own way.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';

const wishlist = (id: string) => String.raw`CREATE TABLE wishlist (
  ${id},
  customer_id INTEGER NOT NULL,
  book_id INTEGER NOT NULL
);
INSERT INTO wishlist (customer_id, book_id) VALUES (1, 4), (2, 9)`;

export const setup: SqlSnippet = {
	sql: wishlist('id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY'),
	sqlite: wishlist('id INTEGER PRIMARY KEY'),
	mysql: wishlist('id INT AUTO_INCREMENT PRIMARY KEY')
};

const wishes = `INSERT INTO wishlist (customer_id, book_id)
VALUES (3, 7), (3, 12)`;

export default {
	shelves: "INSERT INTO categories (id, name) VALUES (6, 'Travel'), (7, 'Art')",
	newIds: {
		sql: `${wishes}\nRETURNING id, book_id`,
		mysql: wishes,
		features: ['returning', 'autoId']
	}
} satisfies Record<string, SqlSnippet>;
