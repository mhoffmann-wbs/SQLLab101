// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	notBerlin: "SELECT name, city FROM customers WHERE city <> 'Berlin'",
	pricey: 'SELECT title, price FROM books WHERE price > 15',
	notPricey: 'SELECT title, price FROM books WHERE NOT price > 15',
	equalsNull: 'SELECT name, email FROM customers WHERE email = NULL'
} satisfies Record<string, string>;
