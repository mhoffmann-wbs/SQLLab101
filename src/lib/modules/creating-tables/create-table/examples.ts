// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (for CREATE TABLE: the new table's columns).
export default {
	reviews: String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER,
  rating INTEGER,
  body VARCHAR(200),
  posted_on DATE
)`
} satisfies Record<string, string>;
