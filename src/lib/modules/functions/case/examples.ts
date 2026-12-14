// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	band: "SELECT title, price, CASE WHEN price < 12 THEN 'cheap' WHEN price < 20 THEN 'normal' ELSE 'expensive' END AS band FROM books",
	label:
		"SELECT id, status, CASE status WHEN 'shipped' THEN 'done' WHEN 'pending' THEN 'open' ELSE 'stopped' END AS label FROM orders",
	soldOutLast:
		'SELECT title, stock FROM books ORDER BY CASE WHEN stock = 0 THEN 1 ELSE 0 END, title'
} satisfies Record<string, string>;
