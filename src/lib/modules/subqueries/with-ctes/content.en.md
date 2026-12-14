<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const two = 'WITH totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id), big AS (SELECT * FROM totals WHERE total > 40) SELECT o.id, o.status, b.total FROM orders o JOIN big b ON b.order_id = o.id';
</script>

How many orders does a customer place on average? Count the orders per customer first, then average those
counts. You can't do it in one go: `AVG(COUNT(*))` is not allowed (see chapter 6). But two steps work,
because a subquery can also stand in **FROM**. Its result is then a table you can query again, called a
**derived table**.

<StepPlayer sql={examples.derived} start="subquery" />

The inner query comes first. It counts the orders per customer: 8 customers have ordered, 18 orders in
total. The result step hands that small table on, and the outer query averages its column `n`: 2.25 orders
per customer who ordered. A subquery in FROM needs a name, here `AS per_customer`.

## WITH: give the step a name

Nested like this, the query reads from the inside out. **WITH** turns that around: you define the step
first, give it a name, and then use it like a table. Such a named step is called a **common table
expression**, or CTE.

<StepPlayer sql={examples.perCustomer} start="subquery" />

The first group of steps belongs to `WITH per_customer`: count the orders per customer. Its result is
handed on, and the main query joins `customers` to it as if `per_customer` were a normal table. The WHERE
step then keeps the customers with at least 3 orders: Emma Schulz, Liam Turner and Hannah Klein.

## Several steps in a row

Separate several CTEs with commas. A later one may use an earlier one:

<SqlPanel snippet={two} />

`totals` sums up each order from its items, `big` keeps the totals above 40, and the main query joins
the orders to `big`. Three orders appear: 3 (60), 7 (52.4) and 18 (51.8).

Why bother? Each step has a name and a place of its own, so the query reads top to bottom and you change a
condition in one spot. You can also test every step on its own: select the inside of a CTE, run just that,
and check it before you build on it.

<TryThis>

- Write a CTE with the number of books per author, then join it to `authors` and keep only the authors with at least 3 books.
- Reuse `per_customer` to find the customer with the most orders: `WHERE n = (SELECT MAX(n) FROM per_customer)`.
- Rename the columns of a CTE in the header: `WITH per_customer (cid, n) AS (…)`.

</TryThis>

Run a derived table on the real database. The name `t` is the part that differs between dialects:

<SqlPanel
snippet={{ sql: 'SELECT COUNT(*) FROM (SELECT DISTINCT country FROM authors) AS t', features: ['derivedAlias'] }}
/>

**Dialect note:** MySQL requires a name for every subquery in FROM. PostgreSQL (since version 16) and
SQLite let you leave it out. Always giving one is the portable habit. WITH works in all three (in MySQL
since version 8.0). There are also recursive CTEs (`WITH RECURSIVE`), which this module doesn't cover.

**Takeaway:** A subquery in FROM is a table you can query again, and it needs a name. `WITH name AS (…)`
puts that step first, so the query reads top to bottom, and several CTEs are separated by commas.
