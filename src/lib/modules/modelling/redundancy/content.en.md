<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const contradiction = `${setup};
UPDATE sales_flat SET customer_city = 'Hamburg'
WHERE order_id = 3;
SELECT DISTINCT customer_name, customer_city
FROM sales_flat
ORDER BY customer_name, customer_city`;
	const delAnomaly = `${setup};
DELETE FROM sales_flat WHERE order_id = 2;
SELECT book_title, book_price FROM sales_flat
WHERE book_title = 'Numbers in the Rain'`;
	const insAnomaly = `${setup};
INSERT INTO sales_flat (book_title, book_price)
VALUES ('Winter Notes', 12.50)`;
	const fix = `${setup};
CREATE TABLE buyers (
  name VARCHAR(50) PRIMARY KEY,
  city VARCHAR(50)
);
CREATE TABLE titles (
  title VARCHAR(60) PRIMARY KEY,
  price DECIMAL(6, 2) NOT NULL
);
CREATE TABLE purchases (
  order_id INTEGER PRIMARY KEY,
  ordered_on DATE NOT NULL,
  buyer_name VARCHAR(50) NOT NULL,
  FOREIGN KEY (buyer_name) REFERENCES buyers (name)
);
CREATE TABLE purchase_lines (
  order_id INTEGER NOT NULL,
  book_title VARCHAR(60) NOT NULL,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (order_id, book_title),
  FOREIGN KEY (order_id) REFERENCES purchases (order_id),
  FOREIGN KEY (book_title) REFERENCES titles (title)
);
INSERT INTO buyers (name, city)
SELECT DISTINCT customer_name, customer_city FROM sales_flat;
INSERT INTO titles (title, price)
SELECT DISTINCT book_title, book_price FROM sales_flat;
INSERT INTO purchases (order_id, ordered_on, buyer_name)
SELECT DISTINCT order_id, ordered_on, customer_name FROM sales_flat;
INSERT INTO purchase_lines (order_id, book_title, quantity)
SELECT order_id, book_title, quantity FROM sales_flat;
UPDATE buyers SET city = 'Hamburg' WHERE name = 'Emma Schulz';
INSERT INTO titles (title, price) VALUES ('Winter Notes', 12.50);
SELECT p.order_id, p.ordered_on, b.name AS customer_name,
       b.city AS customer_city, t.title AS book_title,
       t.price AS book_price, l.quantity
FROM purchase_lines l
JOIN purchases p ON p.order_id = l.order_id
JOIN buyers b ON b.name = p.buyer_name
JOIN titles t ON t.title = l.book_title
ORDER BY p.order_id, t.title`;
</script>

One table with everything looks simple: customer, order, book, price, all in a row. It is also the way that goes wrong most often. Here is a flat table `sales_flat` with the data of four orders from the bookshop:

```sql
CREATE TABLE sales_flat (
  order_id INTEGER NOT NULL,
  ordered_on DATE NOT NULL,
  customer_name VARCHAR(50) NOT NULL,
  customer_city VARCHAR(50),
  book_title VARCHAR(60) NOT NULL,
  book_price DECIMAL(6, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (order_id, book_title)
)
```

Look at the rows (the step-through fills the table out of sight): Emma Schulz and Berlin appear on five rows, and "The Silent Shore" with its price 14.90 appears on two. The same fact is stored again and again. This is called **redundancy**, and it is the source of the trouble. Say Emma moves to Hamburg, and someone updates her latest order:

<StepPlayer sql={examples.move} {setup} start="update" />

**WHERE** selects the three rows of order 3. **SET** gives them the city Hamburg: the old value `Berlin` is struck through, the new one is in bold. Now look at **Table after**: the two rows of order 1 still say Berlin. The statement did exactly what it was told, but Emma now lives in two cities. This is the **update anomaly**: a fact stored in many places has to be changed in all of them, and one forgotten row makes the data contradict itself.

<TryThis>

- Click **Change the query** and change `WHERE order_id = 3` to `WHERE customer_name = 'Emma Schulz'`. Which rows change now, and is the table consistent?
- Change it back, but set the city of `order_id = 6` (Mia Wong) to `'Leeds'`. Is anything contradictory? Why not?

</TryThis>

## The contradiction in the data

A query can show it. `SELECT DISTINCT` lists every pair of name and city once. A consistent table gives one row per customer:

<SqlPanel snippet={contradiction} fresh />

Emma appears twice, with two cities. The database cannot tell which one is true, and neither can you.

## Two more anomalies

Updating is not the only way it hurts.

**Delete anomaly.** Liam Turner's order 2 is the only one in the table that contains "Numbers in the Rain". Delete the order and the book's price goes with it:

<SqlPanel snippet={delAnomaly} fresh />

The SELECT finds no row: the book and its price existed only inside an order. Deleting an order should not delete a book.

**Insert anomaly.** The shop gets a new book, "Winter Notes", that nobody has ordered yet. Where does it go? The table has only one kind of row, a line of an order, and the primary key needs an `order_id`:

<SqlPanel snippet={insAnomaly} fresh />

The INSERT fails on `order_id`. You cannot record a book (or a customer) before the first order exists. Without the NOT NULL, you would have to store a fake order.

## The fix: one fact, one place

Every fact belongs into a table of its own, and the tables point to each other with foreign keys, as in the previous module. Customers, books, orders and order lines each get a table. You do not have to retype the data: `INSERT INTO … SELECT DISTINCT …` copies each kind of fact out of the flat table once. Then the city is changed in one place, a new book fits into `titles` without any order, and a join gives you the flat view back whenever you want it:

<SqlPanel snippet={fix} fresh />

After the copy, `buyers` has 3 rows (Emma once), `titles` 6, `purchases` 4 and `purchase_lines` 7. Emma's city was changed with one UPDATE of one row, and the final join, which has the seven rows of `sales_flat`, shows Hamburg on all of Emma's lines. The book "Winter Notes" is stored without an order. `DISTINCT` works here because the repeated facts agree; if two rows had given "The Silent Shore" different prices, the primary key of `titles` would have refused the second.

Here the names are the keys. That is a shortcut for this example: two customers can have the same name, which is why the bookshop uses an `id` instead. The next module asks what exactly makes a table "well split", and gives the rules a name: the **normal forms**.

**Dialect note:** the anomalies and the fix behave the same in PostgreSQL and SQLite. One thing to know: in SQLite a column of a composite PRIMARY KEY may hold NULL unless you say NOT NULL, while PostgreSQL always makes primary key columns NOT NULL. That is why `sales_flat` declares NOT NULL explicitly: with it, you get an error in both (`null value in column "order_id" … violates not-null constraint` in PostgreSQL, `NOT NULL constraint failed: sales_flat.order_id` in SQLite).

**Takeaway:** a fact that is stored in several rows is **redundant**. Redundancy causes three anomalies: the **update anomaly** (a changed fact stays old somewhere else), the **delete anomaly** (deleting one thing erases another fact) and the **insert anomaly** (a fact cannot be stored without an unrelated one). The cure is to keep each fact in one table and link tables with foreign keys. `INSERT … SELECT DISTINCT` moves the data, a join puts it back together.
