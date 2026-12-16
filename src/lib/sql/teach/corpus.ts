// Queries the teaching engine must answer exactly like PostgreSQL and SQLite (see crosscheck.test.ts).
// An ORDER BY must sort completely (add a tie-breaker such as id), because engines may order ties
// differently. Where the dialects need different SQL, an entry is a snippet with per-dialect text.
import type { SqlSnippet } from '../dialects/snippet.ts';

/** An entry with a setup script runs after it; `only` limits it to one engine (syntax the other lacks). */
export type CorpusEntry =
	SqlSnippet | { sql: SqlSnippet; setup?: SqlSnippet; only?: 'postgres' | 'sqlite' };

export type CorpusCase = Exclude<CorpusEntry, SqlSnippet>;
export const isCorpusCase = (c: CorpusEntry): c is CorpusCase =>
	typeof c === 'object' && ('setup' in c || 'only' in c);

export const corpus: CorpusEntry[] = [
	'SELECT * FROM books',
	'SELECT title, price FROM books',
	'SELECT b.title FROM books AS b',
	'SELECT b.* FROM books b',
	'SELECT title AS book, price * 2 AS double_price FROM books',
	"SELECT name || ' from ' || country FROM authors",
	'SELECT name, born_year + 10 FROM authors',
	'SELECT 7 / 2, 7 % 2, -3 / 2 FROM categories',
	'SELECT price / 2 FROM books',
	'SELECT 7.0 / 2, price * 1.0 / 2 FROM books',
	"SELECT title || ' costs ' || price FROM books",
	'SELECT ROUND(price * 1.5, 1) FROM books',
	'SELECT stock / 4 FROM books',
	'SELECT DISTINCT country FROM authors',
	'SELECT DISTINCT country, city FROM customers',
	'SELECT DISTINCT status FROM orders ORDER BY status',
	'SELECT * FROM books LIMIT 3',
	'SELECT title FROM books LIMIT 3 OFFSET 5',
	'SELECT title FROM books WHERE price < 15',
	'SELECT title FROM books WHERE price <= 15 AND stock > 5',
	'SELECT title FROM books WHERE price > 20 OR stock = 0',
	'SELECT title FROM books WHERE NOT price > 15',
	'SELECT title FROM books WHERE price <> 13.5',
	"SELECT name FROM customers WHERE city = 'Berlin'",
	"SELECT name FROM customers WHERE city <> 'Berlin'",
	'SELECT name FROM customers WHERE city IS NULL',
	'SELECT name FROM customers WHERE city IS NOT NULL',
	'SELECT name FROM customers WHERE email = NULL',
	'SELECT title FROM books WHERE category_id IN (1, 3)',
	"SELECT name FROM customers WHERE city NOT IN ('Berlin', 'London')",
	"SELECT name FROM customers WHERE city NOT IN ('Berlin', NULL)",
	'SELECT title FROM books WHERE published_year BETWEEN 2015 AND 2020',
	'SELECT title FROM books WHERE published_year NOT BETWEEN 2015 AND 2020',
	"SELECT title FROM books WHERE title LIKE 'The%'",
	"SELECT title FROM books WHERE title LIKE '%glass%'",
	"SELECT title FROM books WHERE title LIKE '_a%'",
	"SELECT name FROM customers WHERE email NOT LIKE '%.%@%'",
	"SELECT id FROM orders WHERE ordered_on >= '2024-06-01'",
	"SELECT id FROM orders WHERE ordered_on BETWEEN '2024-03-01' AND '2024-05-31'",
	'SELECT title, price FROM books ORDER BY price, id',
	'SELECT title, price FROM books ORDER BY price DESC, id',
	'SELECT title, price FROM books ORDER BY price NULLS FIRST, id',
	'SELECT title, price FROM books ORDER BY price DESC NULLS LAST, id',
	'SELECT title FROM books ORDER BY stock DESC, title',
	'SELECT title, stock FROM books ORDER BY 2, 1',
	'SELECT title AS t FROM books ORDER BY t',
	'SELECT name, city FROM customers ORDER BY city, name',
	'SELECT title FROM books WHERE stock > 0 ORDER BY price DESC, id LIMIT 3',
	'SELECT UPPER(name), LOWER(country), LENGTH(name) FROM authors',
	'SELECT title, ROUND(price) FROM books',
	'SELECT title, ROUND(price * 1.19, 2) AS gross FROM books',
	'SELECT name, COALESCE(city, country) FROM customers',
	"SELECT name, COALESCE(email, 'no email') FROM customers",
	"SELECT CONCAT(name, ' (', city, ')') FROM customers",
	'SELECT ABS(stock - 10) FROM books',
	'SELECT title, price > 15 FROM books',
	'SELECT name FROM employees WHERE manager_id = 2 OR manager_id IS NULL',
	"SELECT name FROM employees WHERE salary > 3000 AND (role = 'Bookseller' OR role = 'Owner')",
	'SELECT name, salary * 12 AS yearly FROM employees ORDER BY yearly DESC',
	'SELECT * FROM books WHERE price > 100',

	// Chapter 5: functions & expressions
	"SELECT title, CASE WHEN price < 12 THEN 'cheap' WHEN price < 20 THEN 'normal' ELSE 'expensive' END AS band FROM books",
	"SELECT status, CASE status WHEN 'shipped' THEN 1 ELSE 0 END FROM orders",
	"SELECT name, CASE WHEN city IS NULL THEN 'unknown' ELSE city END FROM customers",
	'SELECT title, CAST(price AS INTEGER) FROM books',
	'SELECT CAST(stock AS NUMERIC(10, 2)) / 4 FROM books',
	'SELECT CAST(price AS TEXT), CAST(stock AS TEXT) FROM books',
	"SELECT title || ' (' || CAST(price AS TEXT) || ')' FROM books",
	{
		sql: 'SELECT price::int, stock::numeric / 4 FROM books',
		sqlite: 'SELECT CAST(price AS INTEGER), CAST(stock AS NUMERIC) / 4 FROM books'
	},
	'SELECT UPPER(SUBSTR(name, 1, 3)), LENGTH(TRIM(name)) FROM authors',
	"SELECT REPLACE(title, 'The ', '') FROM books",
	'SELECT SUBSTRING(email, 1, 4), SUBSTR(name, 3) FROM customers',
	'SELECT CEIL(price), FLOOR(price), ROUND(price, 1) FROM books',
	'SELECT MOD(stock, 4), NULLIF(stock, 0) FROM books',
	'SELECT name, salary / 1000 AS k, salary / 1000.0 AS exact FROM employees',
	{
		sql: 'SELECT id, EXTRACT(YEAR FROM ordered_on), EXTRACT(MONTH FROM ordered_on) FROM orders',
		sqlite:
			"SELECT id, CAST(strftime('%Y', ordered_on) AS INTEGER), CAST(strftime('%m', ordered_on) AS INTEGER) FROM orders"
	},
	{
		sql: 'SELECT id, ordered_on + 7 FROM orders',
		sqlite: "SELECT id, date(ordered_on, '+7 days') FROM orders"
	},
	{
		sql: "SELECT id, DATE '2024-12-31' - ordered_on FROM orders",
		sqlite:
			"SELECT id, CAST(julianday('2024-12-31') - julianday(ordered_on) AS INTEGER) FROM orders"
	},
	{
		sql: 'SELECT id FROM orders WHERE EXTRACT(MONTH FROM ordered_on) = 3',
		sqlite: "SELECT id FROM orders WHERE strftime('%m', ordered_on) = '03'"
	},
	"SELECT name FROM customers WHERE joined_on < '2023-01-01'",
	// Chapter 6: aggregation
	'SELECT COUNT(*) FROM books',
	'SELECT COUNT(*), COUNT(price), COUNT(category_id) FROM books',
	'SELECT SUM(stock), AVG(price), MIN(price), MAX(price) FROM books',
	'SELECT COUNT(DISTINCT country), COUNT(country) FROM customers',
	'SELECT category_id, COUNT(*) FROM books GROUP BY category_id',
	'SELECT category_id, COUNT(*) AS n, AVG(price) FROM books GROUP BY category_id ORDER BY n DESC, category_id',
	'SELECT author_id, SUM(stock) FROM books WHERE stock > 0 GROUP BY author_id HAVING SUM(stock) > 10',
	'SELECT country, COUNT(*) FROM customers GROUP BY country HAVING COUNT(*) >= 2 ORDER BY COUNT(*) DESC, country',
	'SELECT status, COUNT(*) FROM orders GROUP BY status',
	'SELECT role, MAX(salary) - MIN(salary) FROM employees GROUP BY role',
	'SELECT COUNT(*), MAX(price) FROM books WHERE price > 100',
	'SELECT category_id, ROUND(AVG(price), 2) FROM books GROUP BY category_id',
	'SELECT customer_id, COUNT(*) FROM orders GROUP BY 1',
	'SELECT SUM(quantity * unit_price) FROM order_items',
	{
		sql: 'SELECT EXTRACT(MONTH FROM ordered_on) AS m, COUNT(*) FROM orders GROUP BY m',
		sqlite: "SELECT strftime('%m', ordered_on) AS m, COUNT(*) FROM orders GROUP BY m"
	},
	// Chapter 7: joins
	'SELECT b.title, a.name FROM books b JOIN authors a ON a.id = b.author_id',
	'SELECT b.title, c.name FROM books b LEFT JOIN categories c ON c.id = b.category_id',
	'SELECT a.name, b.title FROM authors a LEFT JOIN books b ON b.author_id = a.id',
	'SELECT c.name, b.title FROM books b RIGHT JOIN categories c ON c.id = b.category_id',
	'SELECT c.name, b.title FROM books b FULL JOIN categories c ON c.id = b.category_id',
	'SELECT e.name, m.name AS manager FROM employees e LEFT JOIN employees m ON m.id = e.manager_id',
	'SELECT a.name, c.name FROM authors a CROSS JOIN categories c',
	'SELECT c.name, a.name FROM categories c, authors a WHERE a.id = c.id',
	'SELECT * FROM books b JOIN authors a ON a.id = b.author_id',
	'SELECT a.* FROM authors a LEFT JOIN books b ON b.author_id = a.id WHERE b.id IS NULL',
	'SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name',
	'SELECT c.name, COUNT(*) FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.name HAVING COUNT(*) >= 3',
	'SELECT o.id, b.title, oi.quantity FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN books b ON b.id = oi.book_id WHERE o.id = 13',
	'SELECT b.title, b.price, oi.unit_price FROM books b JOIN order_items oi ON oi.book_id = b.id AND oi.unit_price <> b.price',
	'SELECT c.name, SUM(oi.quantity * oi.unit_price) AS total FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id GROUP BY c.id, c.name ORDER BY total DESC, c.name',
	// Chapter 8: subqueries & CTEs
	'SELECT title, price FROM books WHERE price > (SELECT AVG(price) FROM books)',
	'SELECT title, price, (SELECT MAX(price) FROM books) AS top FROM books',
	'SELECT title, price - (SELECT MIN(price) FROM books) AS above_min FROM books WHERE price IS NOT NULL',
	'SELECT (SELECT COUNT(*) FROM books) AS n_books, (SELECT COUNT(*) FROM authors) AS n_authors',
	'SELECT name FROM customers WHERE id IN (SELECT customer_id FROM orders)',
	'SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)',
	'SELECT title FROM books WHERE id IN (SELECT book_id FROM order_items WHERE quantity >= 2)',
	"SELECT name FROM authors WHERE id IN (SELECT author_id FROM books WHERE category_id IN (SELECT id FROM categories WHERE name = 'Fiction'))",
	'SELECT name FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)',
	'SELECT name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)',
	'SELECT b.title, b.price FROM books b WHERE b.price > (SELECT AVG(x.price) FROM books x WHERE x.category_id = b.category_id)',
	'SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders FROM customers c',
	'SELECT category_id, AVG(price) FROM books GROUP BY category_id HAVING AVG(price) > (SELECT AVG(price) FROM books)',
	'SELECT t.customer_id, t.n FROM (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id) AS t WHERE t.n >= 3',
	'SELECT AVG(n) FROM (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id) AS per_customer',
	'WITH cheap AS (SELECT * FROM books WHERE price < 14) SELECT title, price FROM cheap',
	'WITH per_customer AS (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id) SELECT c.name, p.n FROM customers c JOIN per_customer p ON p.customer_id = c.id WHERE p.n >= 3',
	'WITH totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id), big AS (SELECT * FROM totals WHERE total > 40) SELECT o.id, o.status, b.total FROM orders o JOIN big b ON b.order_id = o.id',
	'WITH stats (n, avg_price) AS (SELECT COUNT(*), AVG(price) FROM books) SELECT n, avg_price FROM stats',
	'WITH t AS (SELECT price / 2 AS half FROM books) SELECT half FROM t',
	// Chapter 9: set operations
	'SELECT country FROM authors UNION SELECT country FROM customers',
	'SELECT country FROM authors UNION ALL SELECT country FROM customers',
	'SELECT country FROM authors INTERSECT SELECT country FROM customers',
	'SELECT country FROM customers EXCEPT SELECT country FROM authors',
	"SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'customer' FROM customers ORDER BY name",
	'SELECT country FROM authors UNION SELECT country FROM customers ORDER BY country',
	'SELECT city FROM customers UNION SELECT country FROM authors ORDER BY 1 LIMIT 5',
	'SELECT id FROM books WHERE stock = 0 UNION SELECT book_id FROM order_items WHERE quantity > 1',
	"SELECT customer_id FROM orders WHERE status = 'shipped' EXCEPT SELECT customer_id FROM orders WHERE status = 'cancelled'",
	'SELECT country FROM authors UNION SELECT country FROM customers INTERSECT SELECT country FROM authors',
	// INTERSECT binds tighter in PostgreSQL; SQLite goes left to right (7 rows vs 1)
	"SELECT country FROM authors UNION SELECT country FROM customers INTERSECT SELECT 'UK'",
	"SELECT country FROM customers EXCEPT SELECT country FROM authors UNION SELECT 'Brazil'",
	// Chapter 10: window functions
	'SELECT title, price, ROW_NUMBER() OVER (ORDER BY price DESC, id) AS n FROM books WHERE price IS NOT NULL',
	'SELECT title, price, RANK() OVER (ORDER BY price DESC) AS r, DENSE_RANK() OVER (ORDER BY price DESC) AS d FROM books',
	'SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) AS r FROM books',
	'SELECT title, category_id, price, AVG(price) OVER (PARTITION BY category_id) AS avg_cat FROM books',
	'SELECT title, price, price - AVG(price) OVER () AS diff FROM books',
	'SELECT id, ordered_on, COUNT(*) OVER (ORDER BY ordered_on) AS so_far FROM orders',
	'SELECT order_id, book_id, quantity, SUM(quantity) OVER (ORDER BY order_id) AS running FROM order_items',
	'SELECT order_id, book_id, quantity, SUM(quantity) OVER (ORDER BY order_id, book_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running FROM order_items',
	'SELECT id, salary, AVG(salary) OVER (ORDER BY id ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) AS smooth FROM employees',
	'SELECT id, customer_id, ordered_on, LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS previous FROM orders',
	'SELECT id, ordered_on, LEAD(id, 2, 0) OVER (ORDER BY id) AS later FROM orders',
	'SELECT name, salary, NTILE(3) OVER (ORDER BY salary DESC) AS band FROM employees',
	'SELECT title, category_id, FIRST_VALUE(title) OVER (PARTITION BY category_id ORDER BY price DESC, id) AS top FROM books',
	'SELECT title, LAST_VALUE(title) OVER (ORDER BY id) AS last_so_far FROM books',
	'SELECT title, LAST_VALUE(title) OVER (ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_title FROM books',
	'SELECT category_id, COUNT(*) AS n, RANK() OVER (ORDER BY COUNT(*) DESC) AS r FROM books GROUP BY category_id',
	'SELECT customer_id, COUNT(*) AS n, SUM(COUNT(*)) OVER () AS total FROM orders GROUP BY customer_id',
	'SELECT title, price, ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY price, id) AS n FROM books ORDER BY category_id, n',
	'WITH ranked AS (SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) AS r FROM books) SELECT title, category_id, price FROM ranked WHERE r = 1',
	// Chapter 11: changing data (checked as the table after the change)
	"INSERT INTO categories (id, name) VALUES (9, 'Travel')",
	"INSERT INTO authors VALUES (20, 'Ada Byrne', 'Ireland', 1990), (21, 'Ben Okafor', NULL, NULL)",
	"INSERT INTO books (id, title, author_id, stock, price) VALUES (30, 'New Title', 1, 5, 12.345)",
	"INSERT INTO books (id, title, author_id, stock, published_year) VALUES (31, 'Odd Year', 2, 1, '2020')",
	"INSERT INTO customers (id, name, country, joined_on) SELECT id + 100, name, country, '2025-01-01' FROM authors WHERE country = 'UK'",
	"INSERT INTO categories (id, name) VALUES ((SELECT MAX(id) + 1 FROM categories), 'Essays')",
	'UPDATE books SET price = price * 1.1 WHERE category_id = 2',
	'UPDATE books SET stock = stock + 10, price = 9.99 WHERE stock = 0',
	"UPDATE customers SET city = 'Hamburg' WHERE id = 3",
	'UPDATE books SET stock = 0',
	'UPDATE books SET stock = stock WHERE id < 4',
	'UPDATE books SET price = (SELECT AVG(price) FROM books) WHERE price IS NULL',
	"UPDATE orders SET status = 'cancelled' WHERE id IN (SELECT order_id FROM order_items WHERE quantity > 2)",
	'UPDATE books AS b SET stock = stock - 1 WHERE EXISTS (SELECT 1 FROM order_items oi WHERE oi.book_id = b.id AND oi.quantity > 1)',
	// UPDATE … FROM (PostgreSQL, SQLite; MySQL writes UPDATE … JOIN)
	"UPDATE books SET stock = 0 FROM authors a WHERE a.id = books.author_id AND a.country = 'UK'",
	"UPDATE order_items SET unit_price = b.price * 2 FROM books b JOIN categories c ON c.id = b.category_id WHERE b.id = order_items.book_id AND c.name = 'Fantasy'",
	"UPDATE customers AS cu SET city = 'Online' FROM orders o WHERE o.customer_id = cu.id AND o.status = 'cancelled'",
	'DELETE FROM order_items WHERE quantity = 1',
	"DELETE FROM orders WHERE status = 'cancelled' AND id NOT IN (SELECT order_id FROM order_items)",
	'DELETE FROM order_items',
	'DELETE FROM orders AS o WHERE NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id)',
	'DELETE FROM books WHERE id NOT IN (SELECT book_id FROM order_items) AND stock = 0',
	// RETURNING and upserts (PostgreSQL / SQLite; MySQL has neither in this form)
	'UPDATE books SET stock = stock + 1 WHERE id < 3 RETURNING id, stock, stock * 2 AS doubled',
	'DELETE FROM order_items WHERE order_id = 1 RETURNING book_id, quantity * unit_price AS total',
	"INSERT INTO categories (id, name) VALUES (9, 'Travel') RETURNING *",
	"INSERT INTO categories VALUES (8, 'Q') RETURNING (SELECT COUNT(*) FROM categories) AS n",
	"INSERT INTO categories (id, name) VALUES (2, 'X'), (7, 'Comics') ON CONFLICT DO NOTHING",
	"INSERT INTO categories (id, name) VALUES (2, 'X'), (7, 'Comics') ON CONFLICT (id) DO NOTHING RETURNING id, name",
	"INSERT INTO books (id, title, author_id, stock) VALUES (17, 'Tide Tables', 1, 5), (3, 'A Map of Tea', 3, 20) ON CONFLICT (id) DO UPDATE SET stock = excluded.stock",
	"INSERT INTO books (id, title, author_id, stock) VALUES (3, 'A Map of Tea', 3, 20) ON CONFLICT (id) DO UPDATE SET stock = books.stock + excluded.stock RETURNING id, title, stock",
	"INSERT INTO categories AS c (id, name) VALUES (1, 'X') ON CONFLICT (id) DO UPDATE SET name = c.name || '!'",
	"INSERT INTO categories (id, name) VALUES (1, 'Fiction'), (2, 'Other') ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE excluded.name <> categories.name",
	"INSERT INTO categories (id, name) VALUES (3, 'Poetry') ON CONFLICT (name) DO UPDATE SET name = 'Verse'",
	"INSERT INTO categories (id, name) VALUES (1, 'X') ON CONFLICT (id) DO UPDATE SET name = (SELECT MAX(title) FROM books)",
	// Chapter 12: creating tables (checked as the table afterwards, column names included)
	'CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0, UNIQUE (book_id, body))',
	'CREATE TABLE tags (id INTEGER PRIMARY KEY, label TEXT NOT NULL UNIQUE)',
	'CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY)',
	'CREATE TABLE prices (book_id INTEGER, valid_from DATE, amount NUMERIC(6, 2), PRIMARY KEY (book_id, valid_from))',
	'ALTER TABLE books ADD COLUMN pages INTEGER',
	"ALTER TABLE books ADD COLUMN format TEXT DEFAULT 'paperback'",
	'ALTER TABLE customers ADD COLUMN newsletter INTEGER NOT NULL DEFAULT 0',
	'ALTER TABLE employees DROP COLUMN salary',
	'ALTER TABLE authors RENAME COLUMN born_year TO birth_year',
	'DROP TABLE order_items',
	{
		setup:
			'CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0, UNIQUE (book_id, body))',
		sql: "INSERT INTO reviews (id, book_id, rating, body) VALUES (1, 1, 5, 'Loved it'), (2, 1, 4, 'Good'), (3, 3, 2, NULL)"
	},
	{
		setup:
			'CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0, UNIQUE (book_id, body)); INSERT INTO reviews (id, book_id, rating) VALUES (1, 1, 5), (2, 2, 3), (3, 3, 4)',
		sql: 'SELECT r.id, b.title, r.rating, r.helpful FROM reviews r JOIN books b ON b.id = r.book_id ORDER BY r.id'
	},
	{
		setup:
			'CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0, UNIQUE (book_id, body)); INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4)',
		sql: 'DELETE FROM books WHERE id = 16'
	},
	{
		setup:
			'CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0, UNIQUE (book_id, body)); INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 2, 4)',
		sql: 'SELECT * FROM reviews'
	},
	{
		setup:
			"CREATE TABLE notes (id INTEGER PRIMARY KEY, author_id INTEGER REFERENCES authors (id) ON DELETE SET NULL, text TEXT); INSERT INTO notes (id, author_id, text) VALUES (1, 8, 'a'), (2, 8, 'b'), (3, 1, 'c')",
		sql: 'DELETE FROM authors WHERE id = 8'
	},
	{
		setup: 'CREATE TABLE prices (book_id INTEGER, amount NUMERIC(6, 2))',
		sql: 'INSERT INTO prices VALUES (1, 12.345), (2, 7)'
	},
	{
		setup: 'CREATE TABLE codes (code VARCHAR(5), flag BOOLEAN DEFAULT FALSE)',
		sql: "INSERT INTO codes (code) VALUES ('ab'), ('abcde')"
	},
	{
		setup:
			'CREATE TABLE deliveries (book_id INTEGER, quantity INTEGER); INSERT INTO deliveries VALUES (3, 10), (7, 5), (12, 8)',
		sql: 'UPDATE books SET stock = stock + d.quantity FROM deliveries d WHERE d.book_id = books.id'
	},
	// CREATE TABLE … AS, ADD CONSTRAINT, ALTER COLUMN … TYPE
	"CREATE TABLE cheap AS SELECT id, title, price * 2 AS double_price, price, 'x' AS tag, 1 + 1 FROM books WHERE price < 15",
	'CREATE TABLE per_category AS SELECT category_id, COUNT(*) AS n, MIN(price) AS cheapest FROM books GROUP BY category_id',
	'CREATE TABLE IF NOT EXISTS books AS SELECT 1 AS x',
	{
		setup: 'CREATE TABLE cheap AS SELECT id, title, price FROM books WHERE price < 15',
		sql: "INSERT INTO cheap VALUES (40, 'Copy', 12.345)"
	},
	'ALTER TABLE books ADD CHECK (price > 0)',
	'ALTER TABLE books ADD CONSTRAINT stock_ok CHECK (stock >= 0)',
	{
		setup: 'ALTER TABLE books ADD CONSTRAINT price_ok CHECK (price > 0)',
		sql: 'UPDATE books SET price = 5 WHERE id = 1'
	},
	{ sql: 'ALTER TABLE customers ADD UNIQUE (email)', only: 'postgres' },
	{
		sql: 'ALTER TABLE order_items ADD CONSTRAINT one_line UNIQUE (order_id, book_id)',
		only: 'postgres'
	},
	{
		setup: "CREATE TABLE t (a INTEGER, b TEXT); INSERT INTO t VALUES (9, 'x'), (NULL, 'y')",
		sql: 'ALTER TABLE t ADD CONSTRAINT t_book FOREIGN KEY (a) REFERENCES books (id) ON DELETE CASCADE',
		only: 'postgres'
	},
	{
		setup: "CREATE TABLE t (a INTEGER, b TEXT); INSERT INTO t VALUES (1, 'x'), (2, 'y')",
		sql: 'ALTER TABLE t ADD PRIMARY KEY (a)',
		only: 'postgres'
	},
	{ sql: 'ALTER TABLE books ALTER COLUMN price TYPE INTEGER', only: 'postgres' },
	{ sql: 'ALTER TABLE books ALTER COLUMN stock TYPE TEXT', only: 'postgres' },
	{ sql: 'ALTER TABLE books ALTER COLUMN price SET DATA TYPE NUMERIC(6, 1)', only: 'postgres' },
	{ sql: 'ALTER TABLE books ALTER COLUMN stock TYPE BOOLEAN USING stock > 0', only: 'postgres' },
	{ sql: 'ALTER TABLE books ALTER COLUMN title TYPE VARCHAR(30)', only: 'postgres' },
	{ sql: 'ALTER TABLE customers ALTER COLUMN joined_on TYPE TEXT', only: 'postgres' },
	{
		setup: 'ALTER TABLE books ALTER COLUMN price TYPE INTEGER',
		sql: "INSERT INTO books (id, title, author_id, price, stock) VALUES (40, 'x', 1, 12.5, 1)",
		only: 'postgres'
	},
	// DEFAULT in VALUES (not in SQLite) and DEFAULT VALUES (not in MySQL)
	{
		setup:
			"CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT DEFAULT 'none', stars INTEGER DEFAULT 3)",
		sql: {
			sql: "INSERT INTO notes (id, body, stars) VALUES (1, DEFAULT, 5), (2, 'ok', DEFAULT)",
			sqlite: 'INSERT INTO notes (id, stars) VALUES (1, 5)'
		}
	},
	{
		setup: {
			sql: "CREATE TABLE notes (id INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, body TEXT DEFAULT 'none')",
			sqlite: "CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT DEFAULT 'none')"
		},
		sql: 'INSERT INTO notes DEFAULT VALUES RETURNING id, body'
	},
	{
		setup: {
			sql: "CREATE TABLE notes (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, body TEXT DEFAULT 'none'); INSERT INTO notes (body) VALUES ('first')",
			sqlite:
				"CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT DEFAULT 'none'); INSERT INTO notes (body) VALUES ('first')"
		},
		sql: {
			sql: "INSERT INTO notes (id, body) VALUES (DEFAULT, 'a'), (DEFAULT, DEFAULT) RETURNING id, body",
			sqlite: "INSERT INTO notes (body) VALUES ('a'), (NULL) RETURNING id, body"
		}
	}
];
