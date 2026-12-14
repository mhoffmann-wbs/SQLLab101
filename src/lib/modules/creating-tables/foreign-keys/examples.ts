// Queries this module visualises. Every example runs after `setup`, on the teaching engine and on both real
// engines (crosscheck.test.ts: the changed table afterwards and the number of deleted rows must match).
// The foreign key is written as its own line, which works in all three dialects.
export const setup = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4)`;

export default {
	cascade: 'DELETE FROM books WHERE id = 16'
} satisfies Record<string, string>;
