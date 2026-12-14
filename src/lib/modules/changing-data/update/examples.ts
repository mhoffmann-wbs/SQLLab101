// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (the table after the change and the number of changed rows must match).
export default {
	raise: 'UPDATE books SET price = ROUND(price * 1.1, 2) WHERE category_id = 2'
} satisfies Record<string, string>;
