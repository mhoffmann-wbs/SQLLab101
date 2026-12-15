import type { PlanPanel } from '../panel.ts';

export const create: PlanPanel = {
	snippet: String.raw`CREATE INDEX books_price_idx ON books (price);
SELECT id, title, price
FROM books
WHERE price = 13.5`,
	expect: { postgres: /^8 \| River of Glass \| 13\.50$/, sqlite: /^8 \| River of Glass \| 13\.5$/ }
};

/**
 * The race: 200,000 visits to book pages (which book, how many seconds), the same lookup timed
 * before and after an index on `seconds`. The same text runs on both engines.
 */
export const raceRows = 200_000;
export const raceBuild = String.raw`CREATE TABLE visits (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  seconds INTEGER NOT NULL
);
INSERT INTO visits (id, book_id, seconds)
WITH RECURSIVE n (i) AS (
  SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${raceRows}
)
SELECT i, i % 16 + 1, i * 7 % 600 FROM n`;
export const raceQuery = 'SELECT COUNT(*) AS visits FROM visits WHERE seconds = 123';
export const raceIndex = 'CREATE INDEX visits_seconds_idx ON visits (seconds)';
/** What raceQuery returns, before and after the index. */
export const raceCount = 334;
