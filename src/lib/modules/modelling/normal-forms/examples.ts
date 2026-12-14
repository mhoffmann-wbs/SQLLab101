// Queries this module visualises. Every example runs after `setup`, on the teaching engine and on both
// real engines (crosscheck.test.ts). The tags column holds a list on purpose: that is the problem.
export const setup = String.raw`CREATE TABLE books_flat (
  id INTEGER PRIMARY KEY,
  title TEXT,
  tags TEXT
);
INSERT INTO books_flat (id, title, tags) VALUES
  (1, 'The Silent Shore', 'cosy, classic'),
  (2, 'Numbers in the Rain', 'crime, not cosy'),
  (3, 'A Map of Tea', 'cosy-crime'),
  (4, 'Quiet Engines', 'classic, travel'),
  (5, 'The Salt Road', 'cosy')`;

export default {
	cosy: String.raw`SELECT id, title
FROM books_flat
WHERE tags LIKE '%cosy%'
ORDER BY id`
} satisfies Record<string, string>;
