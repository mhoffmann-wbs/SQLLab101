<!-- Dev-only test bench for the step player (404 in production builds). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import DialectSwitch from '#lib/ui/DialectSwitch.svelte';
	import { dialect } from '#lib/sql/dialect.svelte.ts';

	onMount(() => dialect.load());
</script>

<main style="max-width: 900px; margin: 2rem auto; padding: 0 1rem">
	<h1>Step player</h1>
	<DialectSwitch label="SQL dialect" />
	<h2>WHERE with NULL</h2>
	<StepPlayer sql="SELECT title, price FROM books WHERE price < 15" start="where" />
	<h2>Everything</h2>
	<StepPlayer
		sql="SELECT DISTINCT author_id FROM books WHERE stock > 0 ORDER BY author_id DESC LIMIT 4"
	/>
	<h2>Sort key not selected, NULL order</h2>
	<StepPlayer sql="SELECT title FROM books ORDER BY price DESC, id" start="orderBy" />
	<h2>LEFT JOIN</h2>
	<StepPlayer
		sql="SELECT a.name, b.title FROM authors a LEFT JOIN books b ON b.author_id = a.id"
		start="join"
	/>
	<h2>GROUP BY + HAVING</h2>
	<StepPlayer
		sql="SELECT category_id, COUNT(*) AS n FROM books GROUP BY category_id HAVING COUNT(*) >= 3 ORDER BY n DESC"
		start="groupBy"
	/>
	<h2>Scalar subquery</h2>
	<StepPlayer
		sql="SELECT title, price FROM books WHERE price > (SELECT AVG(price) FROM books)"
		start="where"
	/>
	<h2>Correlated EXISTS</h2>
	<StepPlayer
		sql="SELECT name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)"
		start="where"
	/>
	<h2>CTE</h2>
	<StepPlayer
		sql="WITH per_customer AS (SELECT customer_id, COUNT(*) AS n FROM orders GROUP BY customer_id) SELECT c.name, p.n FROM customers c JOIN per_customer p ON p.customer_id = c.id WHERE p.n >= 3"
	/>
	<h2>UNION</h2>
	<StepPlayer
		sql="SELECT country FROM authors UNION SELECT country FROM customers ORDER BY country"
		start="setop"
	/>
	<h2>EXCEPT</h2>
	<StepPlayer
		sql="SELECT country FROM customers EXCEPT SELECT country FROM authors"
		start="setop"
	/>
	<h2>Window: RANK per category</h2>
	<StepPlayer
		sql="SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) AS r FROM books"
		start="window"
	/>
	<h2>Window: running total</h2>
	<StepPlayer
		sql="SELECT id, ordered_on, COUNT(*) OVER (ORDER BY ordered_on) AS so_far FROM orders"
		start="window"
	/>
	<h2>UPDATE</h2>
	<StepPlayer sql="UPDATE books SET price = price * 1.1 WHERE category_id = 2" start="update" />
	<h2>DELETE without WHERE</h2>
	<StepPlayer sql="DELETE FROM order_items" start="delete" />
	<h2>INSERT VALUES</h2>
	<StepPlayer
		sql="INSERT INTO authors (id, name, country) VALUES (20, 'Ada Byrne', 'Ireland'), (21, 'Ben Okafor', NULL)"
		start="insert"
	/>
	<h2>CREATE TABLE</h2>
	<StepPlayer
		sql="CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0)"
	/>
	<h2>INSERT into a new table (setup)</h2>
	<StepPlayer
		setup="CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0)"
		sql="INSERT INTO reviews (id, book_id, rating) VALUES (1, 3, 5), (2, 16, 4)"
		start="insert"
	/>
	<h2>ON DELETE CASCADE</h2>
	<StepPlayer
		setup="CREATE TABLE reviews (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id) ON DELETE CASCADE, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5), body VARCHAR(200), helpful INTEGER DEFAULT 0); INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 4), (3, 2, 3)"
		sql="DELETE FROM books WHERE id = 16"
		start="cascade"
	/>
	<h2>ALTER TABLE</h2>
	<StepPlayer sql="ALTER TABLE authors DROP COLUMN born_year" start="alter" />
	<h2 id="alter-type">ALTER COLUMN … TYPE / MODIFY</h2>
	<StepPlayer
		sql={{
			sql: 'ALTER TABLE books ALTER COLUMN price TYPE INTEGER',
			mysql: 'ALTER TABLE books MODIFY price INT'
		}}
		start="alter"
	/>
	<h2 id="add-constraint">ADD CONSTRAINT</h2>
	<StepPlayer sql="ALTER TABLE books ADD CONSTRAINT stock_ok CHECK (stock >= 0)" start="alter" />
	<h2 id="create-as">CREATE TABLE … AS</h2>
	<StepPlayer
		sql="CREATE TABLE cheap AS SELECT id, title, price FROM books WHERE price < 12"
		start="create"
	/>
	<h2 id="update-from">UPDATE … FROM</h2>
	<StepPlayer
		sql={{
			sql: "UPDATE books SET stock = 0 FROM authors a WHERE a.id = books.author_id AND a.country = 'UK'",
			mysql:
				"UPDATE books JOIN authors a ON a.id = books.author_id SET stock = 0 WHERE a.country = 'UK'"
		}}
		start="update"
	/>
	<h2>Per-dialect snippet</h2>
	<StepPlayer
		sql={{
			sql: 'SELECT id, EXTRACT(MONTH FROM ordered_on) AS m FROM orders',
			sqlite: "SELECT id, strftime('%m', ordered_on) AS m FROM orders"
		}}
		start="result"
	/>
	<h2>Unsupported</h2>
	<StepPlayer sql="SELECT title FROM books UNION SELECT name FROM authors" />
	<h2>Constraint error</h2>
	<StepPlayer sql="DELETE FROM authors WHERE id = 1" />
</main>
