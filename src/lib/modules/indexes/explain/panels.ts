import { raceBuild } from '../how-indexes-work/panels.ts';
import type { PlanPanel } from '../panel.ts';
import { joinQuery } from './plans.ts';

const explain = (query: string) => ({
	sql: `EXPLAIN ${query}`,
	sqlite: `EXPLAIN QUERY PLAN ${query}`,
	features: ['explain' as const]
});

export const scan: PlanPanel = {
	snippet: explain(String.raw`SELECT title, price FROM books WHERE price > 20`),
	expect: {
		postgres: /^Seq Scan on books .*\n\s+Filter: \(price > '20'::numeric\)$/,
		sqlite: /^\d+ \| 0 \| \d+ \| SCAN books$/
	}
};

export const byKey: PlanPanel = {
	snippet: explain(String.raw`SELECT title, price FROM books WHERE id = 7`),
	expect: {
		postgres: /^Index Scan using books_pkey on books .*\n\s+Index Cond: \(id = 7\)$/,
		sqlite: /SEARCH books USING INTEGER PRIMARY KEY \(rowid=\?\)$/
	}
};

export const join: PlanPanel = {
	snippet: explain(joinQuery),
	expect: {
		postgres:
			/^Nested Loop .*\n.*Index Scan using customers_pkey on customers c[^]*Seq Scan on orders o/,
		sqlite: /SEARCH c USING INTEGER PRIMARY KEY \(rowid=\?\)\n.*SCAN o$/
	}
};

const smallIndex = 'CREATE INDEX books_price_idx ON books (price);\n';
const priceQuery = 'SELECT title, price FROM books WHERE price > 20';

export const small: PlanPanel = {
	snippet: {
		sql: `${smallIndex}EXPLAIN ${priceQuery}`,
		sqlite: `${smallIndex}EXPLAIN QUERY PLAN ${priceQuery}`,
		features: ['explain', 'smallTablePlan']
	},
	expect: {
		postgres: /^Seq Scan on books .*\n\s+Filter: \(price > '20'::numeric\)$/,
		sqlite: /SEARCH books USING INDEX books_price_idx \(price>\?\)$/
	}
};

export const noSeqScan: PlanPanel = {
	snippet: {
		sql: `${smallIndex}EXPLAIN ${priceQuery}`,
		postgres: `${smallIndex}SET enable_seqscan = off;\nEXPLAIN ${priceQuery}`,
		sqlite: `${smallIndex}EXPLAIN QUERY PLAN ${priceQuery}`,
		features: ['explain', 'smallTablePlan']
	},
	expect: {
		postgres:
			/^Index Scan using books_price_idx on books .*\n\s+Index Cond: \(price > '20'::numeric\)$/,
		sqlite: /SEARCH books USING INDEX books_price_idx \(price>\?\)$/
	}
};

const bigIndex = '\nCREATE INDEX visits_seconds_idx ON visits (seconds);\n';
const bigQuery = 'SELECT * FROM visits WHERE seconds = 123';

export const big: PlanPanel = {
	snippet: {
		sql: `${raceBuild};${bigIndex}EXPLAIN ${bigQuery}`,
		sqlite: `${raceBuild};${bigIndex}EXPLAIN QUERY PLAN ${bigQuery}`,
		mysql: `SET cte_max_recursion_depth = 200000;\n${raceBuild};${bigIndex}EXPLAIN ${bigQuery}`,
		features: ['explain']
	},
	expect: {
		postgres:
			/^Bitmap Heap Scan on visits .*\n\s+Recheck Cond: \(seconds = 123\)\n\s+->\s+Bitmap Index Scan on visits_seconds_idx .*\n\s+Index Cond: \(seconds = 123\)$/,
		sqlite: /SEARCH visits USING INDEX visits_seconds_idx \(seconds=\?\)$/
	}
};
