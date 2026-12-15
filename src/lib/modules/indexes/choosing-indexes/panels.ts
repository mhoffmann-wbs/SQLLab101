import type { FeatureId } from '#lib/sql/dialects/features.ts';
import type { PlanPanel } from '../panel.ts';
import { joinQuery } from '../explain/plans.ts';

const off = 'SET enable_seqscan = off;\n';
/** PostgreSQL text with seq scans switched off, SQLite text with EXPLAIN QUERY PLAN. */
const plan = (before: string, query: string, features: FeatureId[] = []) => ({
	sql: `${before}EXPLAIN ${query}`,
	postgres: `${before}${off}EXPLAIN ${query}`,
	sqlite: `${before}EXPLAIN QUERY PLAN ${query}`,
	features: ['explain', ...features] as FeatureId[]
});

export const list: PlanPanel = {
	snippet: {
		sql: "SELECT indexname, indexdef\nFROM pg_indexes\nWHERE tablename = 'customers'\nORDER BY indexname",
		sqlite:
			"SELECT name, sql\nFROM sqlite_master\nWHERE type = 'index' AND tbl_name = 'customers'\nORDER BY name",
		mysql: 'SHOW INDEX FROM customers',
		features: ['listIndexes']
	},
	expect: {
		postgres:
			/^customers_email_key \| CREATE UNIQUE INDEX [^\n]*\(email\)\ncustomers_pkey \| CREATE UNIQUE INDEX [^\n]*\(id\)$/,
		sqlite: /^sqlite_autoindex_customers_1 \| NULL$/
	}
};

export const fk: PlanPanel = {
	snippet: plan('CREATE INDEX orders_customer_idx ON orders (customer_id);\n', joinQuery, [
		'foreignKeyIndex'
	]),
	expect: {
		postgres:
			/Index Scan using customers_pkey[^]*Index Scan using orders_customer_idx on orders o[^\n]*\n\s+Index Cond: \(customer_id = 1\)$/,
		sqlite:
			/SEARCH c USING INTEGER PRIMARY KEY \(rowid=\?\)\n.*SEARCH o USING INDEX orders_customer_idx \(customer_id=\?\)$/
	}
};

const composite = 'CREATE INDEX orders_status_date_idx ON orders (status, ordered_on);\n';

export const pending: PlanPanel = {
	snippet: plan(
		composite,
		"SELECT id, ordered_on\nFROM orders\nWHERE status = 'pending'\nORDER BY ordered_on"
	),
	// Anchored at both ends: one index step and nothing else, so no Sort step / temp B-tree.
	expect: {
		postgres:
			/^Index Scan using orders_status_date_idx on orders [^\n]*\n\s+Index Cond: \(status = 'pending'::text\)$/,
		sqlite:
			/^\d+ \| 0 \| \d+ \| SEARCH orders USING COVERING INDEX orders_status_date_idx \(status=\?\)$/
	}
};

export const secondColumn: PlanPanel = {
	snippet: plan(composite, "SELECT id, ordered_on\nFROM orders\nWHERE ordered_on >= '2024-06-01'"),
	expect: {
		postgres:
			/^Index Scan using orders_status_date_idx on orders [^\n]*\n\s+Index Cond: \(ordered_on >= '2024-06-01'::date\)$/,
		sqlite: /^\d+ \| 0 \| \d+ \| SCAN orders USING COVERING INDEX orders_status_date_idx$/
	}
};

const lowerQuery = "SELECT id, name\nFROM customers\nWHERE LOWER(email) = 'mia.w@example.com'";

export const lower: PlanPanel = {
	snippet: plan('', lowerQuery),
	expect: {
		postgres:
			/^Seq Scan on customers [^\n]*\n\s+Disabled: true\n\s+Filter: \(lower\(email\) = 'mia\.w@example\.com'::text\)$/,
		sqlite: /^\d+ \| 0 \| \d+ \| SCAN customers$/
	}
};

const lowerIndex = 'CREATE INDEX customers_email_lower_idx ON customers (LOWER(email));\n';

export const lowerFixed: PlanPanel = {
	snippet: {
		...plan(lowerIndex, lowerQuery, ['expressionIndex']),
		mysql: `CREATE INDEX customers_email_lower_idx ON customers ((LOWER(email)));\nEXPLAIN ${lowerQuery}`
	},
	expect: {
		postgres:
			/^Index Scan using customers_email_lower_idx on customers [^\n]*\n\s+Index Cond: \(lower\(email\) = 'mia\.w@example\.com'::text\)$/,
		sqlite: /SEARCH customers USING INDEX customers_email_lower_idx \(<expr>=\?\)$/
	}
};

const priceIndex = 'CREATE INDEX books_price_idx ON books (price);\n';

export const drop: PlanPanel = {
	snippet: {
		sql: `${priceIndex}DROP INDEX books_price_idx;\nSELECT indexname FROM pg_indexes WHERE tablename = 'books'`,
		sqlite: `${priceIndex}DROP INDEX books_price_idx;\nSELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'books'`,
		mysql: `${priceIndex}DROP INDEX books_price_idx ON books;\nSHOW INDEX FROM books`,
		features: ['dropIndex', 'listIndexes']
	},
	expect: { postgres: /^books_pkey$/, sqlite: /^$/ }
};
