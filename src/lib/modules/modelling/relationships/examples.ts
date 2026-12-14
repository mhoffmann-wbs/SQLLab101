// Queries this module visualises. Every one runs after `setup` (a tag system: tags + the junction table
// book_tags), on the teaching engine and on both real engines. Ids are explicit: PostgreSQL does not
// number a plain INTEGER PRIMARY KEY.
export const setup = String.raw`CREATE TABLE tags (
  id INTEGER PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE
);
CREATE TABLE book_tags (
  book_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (book_id, tag_id),
  FOREIGN KEY (book_id) REFERENCES books (id),
  FOREIGN KEY (tag_id) REFERENCES tags (id)
);
INSERT INTO tags (id, name)
VALUES (1, 'cosy'), (2, 'classic'), (3, 'travel');
INSERT INTO book_tags (book_id, tag_id)
VALUES (1, 1), (1, 2), (3, 1), (3, 3), (5, 2), (5, 3), (12, 1)`;

export default {
	tagged: String.raw`SELECT b.title, t.name AS tag
FROM books b
JOIN book_tags bt ON bt.book_id = b.id
JOIN tags t ON t.id = bt.tag_id
ORDER BY b.title, t.name`
} satisfies Record<string, string>;
