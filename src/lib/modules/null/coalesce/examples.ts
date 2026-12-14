// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	spread: 'SELECT title, price, stock, price * stock AS stock_value FROM books',
	label: "SELECT name, city, COALESCE(city, 'unknown') AS place FROM customers",
	fallback: 'SELECT name, COALESCE(city, country) AS place FROM customers'
} satisfies Record<string, string>;
