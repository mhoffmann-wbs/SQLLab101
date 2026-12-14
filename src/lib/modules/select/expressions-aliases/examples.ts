// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	withTax: 'SELECT title, price, price * 1.19 AS price_with_tax FROM books',
	stockValue: 'SELECT title, stock * price AS stock_value FROM books',
	unnamed: 'SELECT title, stock * price FROM books',
	boxes: 'SELECT title, stock, stock / 4 AS boxes FROM books',
	perPerson: 'SELECT title, ROUND(price / 3, 2) AS price_per_person FROM books',
	label: "SELECT title || ' (' || published_year || ')' AS label FROM books"
} satisfies Record<string, string>;
