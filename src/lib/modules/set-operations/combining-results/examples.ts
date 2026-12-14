// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	sorted:
		"SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'category' FROM categories ORDER BY name",
	precedence:
		"SELECT country FROM authors UNION SELECT country FROM customers INTERSECT SELECT 'UK'"
} satisfies Record<string, string>;
