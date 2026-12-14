// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	cheap: 'SELECT title, price FROM books WHERE price < 15',
	berlin: "SELECT name, city FROM customers WHERE city = 'Berlin'",
	soldOut: 'SELECT title, stock FROM books WHERE stock = 0'
} satisfies Record<string, string>;
