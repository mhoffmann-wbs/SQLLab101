// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (for INSERT: the table afterwards and the number of rows added).
export default {
	shelves: "INSERT INTO categories (id, name) VALUES (6, 'Travel'), (7, 'Art')"
} satisfies Record<string, string>;
