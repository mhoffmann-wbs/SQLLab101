// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	inList: 'SELECT title, category_id FROM books WHERE category_id IN (1, 3)',
	orList: 'SELECT title, category_id FROM books WHERE category_id = 1 OR category_id = 3',
	between: 'SELECT title, published_year FROM books WHERE published_year BETWEEN 2015 AND 2020',
	dates:
		"SELECT id, ordered_on, status FROM orders WHERE ordered_on BETWEEN '2024-03-01' AND '2024-05-31'",
	like: "SELECT title FROM books WHERE title LIKE 'The%'",
	underscore: "SELECT name FROM authors WHERE name LIKE '_a%'",
	notIn: "SELECT name, city FROM customers WHERE city NOT IN ('Berlin', 'London')",
	notLike: "SELECT title FROM books WHERE title NOT LIKE 'The%'"
} satisfies Record<string, string>;
