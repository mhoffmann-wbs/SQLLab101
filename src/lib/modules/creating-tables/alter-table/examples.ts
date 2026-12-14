// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both real
// engines (the changed table afterwards, column names included, must match).
export default {
	format: "ALTER TABLE books ADD COLUMN format VARCHAR(20) DEFAULT 'paperback'"
} satisfies Record<string, string>;
