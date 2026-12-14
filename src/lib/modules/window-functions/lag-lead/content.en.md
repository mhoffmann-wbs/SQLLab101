<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const days = {
		sql: 'SELECT customer_id, id, ordered_on, ordered_on - LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS days FROM orders',
		sqlite: 'SELECT customer_id, id, ordered_on, CAST(julianday(ordered_on) - julianday(LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on)) AS INTEGER) AS days FROM orders',
		mysql: 'SELECT customer_id, id, ordered_on, DATEDIFF(ordered_on, LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on)) AS days FROM orders',
		features: ['dateDiff']
	};
	const offset = 'SELECT id, ordered_on, LAG(id, 1, 0) OVER (ORDER BY id) AS prev_id, LEAD(id, 2, 0) OVER (ORDER BY id) AS two_later FROM orders';
	const first = 'SELECT customer_id, id, ordered_on, FIRST_VALUE(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS first_order FROM orders';
	const change = 'SELECT name, hired_on, salary, salary - LAG(salary) OVER (ORDER BY hired_on) AS diff FROM employees';
</script>

Sometimes a row needs to know about its neighbour. When did this customer order the time before? Did the
salary go up or down compared with the person hired just before? With the tools so far you would need a
self join. **LAG** and **LEAD** are shorter: `LAG(x)` returns `x` from the **previous** row of the window,
`LEAD(x)` from the **next** one. "Previous" means in the order of the window's ORDER BY.

<StepPlayer sql={examples.previous} start="window" />

In the OVER step the orders are grouped by customer and sorted by date. Each row now has the date of the
order before it in the `previous` column. `PARTITION BY customer_id` matters here: "previous" stays within
the same customer, and the window never reaches over to another one. The first order of every customer has
nothing before it, so `previous` is NULL. There are 8 NULLs, one for each of the 8 customers who ordered
at all (Oliver Smith and Jonas Weber have no orders).

## Days between orders

Subtract the previous date from the current one and you get the gap. How dates are subtracted depends on
the dialect, so this panel changes with the switch in the header:

<SqlPanel snippet={days} />

The first order of each customer still gives NULL: NULL minus anything is NULL. The longest gap is 192
days, customer 3 between orders 4 and 16.

## Another distance, another default

`LAG(x, n, default)` takes two optional extra arguments: `n` is how many rows back to look (the default is
1), and `default` is what to return instead of NULL when there is no such row.

<SqlPanel snippet={offset} />

For the first order, `LAG` finds nothing and returns the 0 you passed. `LEAD(id, 2, 0)` looks two rows
ahead, so the last two orders get 0.

## FIRST_VALUE: the start of the window

`FIRST_VALUE(x)` returns `x` from the first row of the window. Together with `PARTITION BY` that gives every
row the date of its customer's first order:

<SqlPanel snippet={first} />

Order 11 belongs to customer 1, whose first order was on 2024-01-05, so that is what the row shows. The
mirror image, `LAST_VALUE`, needs an explicit frame, as the previous module showed.

## Change from one row to the next

The typical use of LAG is the **difference** between neighbours: price changes, growth per month, steps in a
series. Here it is the salary compared with the employee hired just before:

<SqlPanel snippet={change} />

Clara Brandt, the first, has NULL. Felix Wagner earns 1900 less than Clara, and Julia Novak is the only one
who earns more than the person hired before her (+500).

<TryThis>

- Show every order with the date of the customer's **next** order, using `LEAD`.
- Show the gap in days to the next order instead of the previous one. Which order has no next order?
- List the `books` ordered by `price`, each with the title of the next more expensive book.
- In the first example, remove `PARTITION BY customer_id`. What does `previous` mean now?

</TryThis>

**Dialect note:** `LAG`, `LEAD` and `FIRST_VALUE` are the same in PostgreSQL, SQLite (3.25 or newer) and
MySQL (8.0 or newer). The date arithmetic around them is not. PostgreSQL subtracts dates directly,
SQLite needs `julianday()` (a plain `-` would only subtract the leading numbers of the text, and give 0),
and MySQL uses `DATEDIFF()`. The panel above shows each variant when you switch the dialect.

**Takeaway:** `LAG(x)` reads `x` from the previous row and `LEAD(x)` from the next one, within the order of
the window and, with `PARTITION BY`, within each group. The first or last row gets NULL, or the default you
pass as the third argument. `FIRST_VALUE(x)` reads from the first row, and subtracting a neighbour gives
the change from row to row.
