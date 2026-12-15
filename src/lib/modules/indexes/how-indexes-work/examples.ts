// The step-through of this module: a WHERE without an index is a full scan, every row is checked.
export default {
	scan: String.raw`SELECT id, title, price
FROM books
WHERE price = 13.5`
} satisfies Record<string, string>;
