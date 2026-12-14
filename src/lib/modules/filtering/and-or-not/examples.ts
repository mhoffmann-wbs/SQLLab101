// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	both: 'SELECT title, price, stock FROM books WHERE price < 15 AND stock > 5',
	either: 'SELECT title, price, stock FROM books WHERE stock = 0 OR price > 25',
	not: 'SELECT title, stock FROM books WHERE NOT stock = 0',
	noParens:
		"SELECT name, role, salary FROM employees WHERE role = 'Bookseller' OR role = 'Warehouse' AND salary > 3000",
	parens:
		"SELECT name, role, salary FROM employees WHERE (role = 'Bookseller' OR role = 'Warehouse') AND salary > 3000"
} satisfies Record<string, string>;
