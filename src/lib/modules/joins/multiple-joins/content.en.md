<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const lastTitle = 'SELECT o.id, b.title FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN books b ON b.id = oi.book_id WHERE o.customer_id = 3 ORDER BY o.id, b.title';
</script>

One join links two tables. For more you simply write more joins, one after the other. The question "which
books did customer 1 order?" crosses three tables, because an order does not contain titles. It only
points to rows in `order_items`, and those point to `books`:

`orders` → `order_items` → `books`

<StepPlayer sql={examples.orderLines} start="join" />

Step through the two JOIN steps. First `orders o JOIN order_items oi` attaches the items to each order. The
result of that join then becomes the left side of the second one, `JOIN books b`, which adds the book
details. Each JOIN is one step, and each ON condition follows one foreign key: `oi.order_id = o.id`, then
`b.id = oi.book_id`.

WHERE runs after all the joins. Customer 1 (Emma Schulz) has 3 orders with 6 order items, so 6 rows
remain. An order with several books appears once per book.

Notice that `customer_id` lives in `orders`, so you can filter on it without joining `customers`. Join a
table only when you need its columns.

## Joins plus GROUP BY

Joined rows can be grouped like any others. How much has each customer spent? Revenue is
`quantity * unit_price` of every order item, summed per customer:

<StepPlayer sql={examples.revenue} start="join" />

Customers who have never ordered, Oliver Smith and Jonas Weber, are missing: both joins are INNER JOINs.
Hannah Klein is the biggest spender with 128.20. If you want everyone in the list, with 0 for the customers
without orders, both joins must become LEFT JOINs (with only the first one, the second inner join would drop them again), and the sum would then need `COALESCE`.

<TryThis>

- Change `o.customer_id = 1` to `3`. Which order was cancelled, and what was in it?
- Add `o.status` to the SELECT of the first query. What do you see?
- Add `ORDER BY o.id, b.title` to the first query so the rows are always in the same order.
- In the revenue query, change both `JOIN`s to `LEFT JOIN`. Who appears, and what is their `spent`?

</TryThis>

You can run the query for another customer yourself:

<SqlPanel snippet={lastTitle} />

**Dialect note:** joins work the same in all dialects, but money does not look the same. `SUM` over decimal
prices gives `128.20` in PostgreSQL, an exact decimal. SQLite stores numbers like these as binary
floating point, so it shows `128.2`, and `51` instead of `51.00`. In other sums it can show tiny rounding
errors. Wrap the sum in `ROUND(…, 2)` when you need the same display everywhere.

**Takeaway:** chain joins to follow foreign keys across several tables: every `JOIN … ON` adds one table.
The conditions follow the keys, WHERE filters the joined rows, and GROUP BY can then summarise them.
