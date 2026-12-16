// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines (the table after the change and the number of changed rows must match; per-dialect
// snippets: each dialect's text on its own engine). MySQL's text has no engine: only the visualiser
// models ON DUPLICATE KEY UPDATE and INSERT IGNORE.
import type { SqlSnippet } from '#lib/sql/dialects/snippet.ts';

const rows = `INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20)`;

export default {
	update: {
		sql: `${rows}
ON CONFLICT (id) DO UPDATE SET stock = excluded.stock`,
		mysql: `${rows} AS new
ON DUPLICATE KEY UPDATE stock = new.stock`,
		features: ['upsert']
	},
	nothing: {
		sql: `${rows}
ON CONFLICT (id) DO NOTHING`,
		mysql: rows.replace('INSERT INTO', 'INSERT IGNORE INTO'),
		features: ['upsert']
	}
} satisfies Record<string, SqlSnippet>;
