// Queries this module visualises. Every one runs after `setup` (the reviews table with its rules), on the
// teaching engine and on both real engines.
export const setup = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body VARCHAR(200),
  helpful INTEGER DEFAULT 0,
  UNIQUE (book_id, body)
)`;

export default {
	add: String.raw`INSERT INTO reviews (id, book_id, rating, body)
VALUES (1, 1, 5, 'Loved it'), (2, 2, 4, 'Solid')`
} satisfies Record<string, string>;
