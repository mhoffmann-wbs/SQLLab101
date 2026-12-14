<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const ties = 'SELECT order_id, book_id, quantity, SUM(quantity) OVER (ORDER BY order_id) AS copies_so_far FROM order_items';
	const rowsFrame = 'SELECT order_id, book_id, quantity, SUM(quantity) OVER (ORDER BY order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS copies_so_far FROM order_items';
	const moving = 'SELECT id, hired_on, salary, AVG(salary) OVER (ORDER BY hired_on ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) AS smooth FROM employees';
	const nth = 'SELECT customer_id, id, ordered_on, COUNT(*) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS nth_order FROM orders';
	const lastValue = 'SELECT id, title, LAST_VALUE(title) OVER (ORDER BY id) AS last_title FROM books';
	const lastFixed = 'SELECT id, title, LAST_VALUE(title) OVER (ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_title FROM books';
</script>

In the last module an aggregate with `OVER ()` or `PARTITION BY` gave every row the same number: the total
of its whole group. Add an **ORDER BY inside OVER** and that changes. The aggregate no longer looks at all
rows of the partition, only at the rows from the start up to the **current row**. That is a **running
total**: how many copies have we sold so far?

<StepPlayer sql={examples.running} start="window" />

In the OVER step the rows are in the order of the window: first by `order_id`, then by `book_id`. The
`copies_so_far` column adds up one row more each time: 1, then 1 + 2 = 3, then 3 + 1 = 4, and so on. The
last row shows 33, the number of all copies in all orders. The window function didn't remove any rows,
so all 26 order items are still there.

## Ties: the default frame includes peers

Sort only by `order_id` and look at order 1, which has two items:

<SqlPanel snippet={ties} />

Both rows of order 1 show 3, and not 1 and then 3. The same happens for order 3 (three items, all 8).
The reason: by default the window reaches from the start to the current row **and to all rows that are tied
with it** in the ORDER BY. These rows are the current row's _peers_. Both items of order 1 have the same
`order_id`, so each sees the other.

There are two ways out. Either sort completely, as in the first example (`ORDER BY order_id, book_id`), so
that no two rows are tied. Or say what you mean with an explicit **frame**:

<SqlPanel snippet={rowsFrame} />

`ROWS` counts physical rows instead of looking for peers. Order 1 now gives 1 and then 3. Which of its two
items comes first is left to the database, though, so sorting completely is still the safer habit.

## The frame: which rows around the current one?

The part after `ROWS` is the **frame**. `BETWEEN … AND …` names the first and the last row of the window
relative to the current row: `n PRECEDING` is n rows before it, `CURRENT ROW` is the row itself and
`n FOLLOWING` is n rows after it. `UNBOUNDED PRECEDING` and `UNBOUNDED FOLLOWING` mean the first and the last
row of the partition.

With a frame that reaches one row to each side, you get a **moving average**: it smooths a series by
averaging every value with its neighbours.

<SqlPanel snippet={moving} />

Employees are sorted by hire date. The first row only has one neighbour (there is no row before it), so its
frame has two rows: the average of 6200 and 4300 is 5250. The last row is the same: the average of 2700 and
2600 is 2650. All rows in between average three salaries.

## Starting over for each group

Combine the running total with `PARTITION BY` and it restarts in every partition:

<SqlPanel snippet={nth} />

`COUNT(*)` that grows row by row is a counter: the 1st, 2nd, 3rd order of each customer. Customers 1, 2 and 7
have three orders, so they reach 3. No customer has two orders on the same day, so there are no ties here.

## The LAST_VALUE trap

`LAST_VALUE(x)` should give the last value of the window. Try it:

<SqlPanel snippet={lastValue} />

Every row returns **its own title**. That is the default frame again: it ends at the current row, so the
last row of the frame is always the current one. To look at the real end, widen the frame:

<SqlPanel snippet={lastFixed} />

Now every row shows "The Weather Book", the title of book 16, the last in the table.

<TryThis>

- Show the running total of revenue per order item: `SUM(quantity * unit_price) OVER (ORDER BY order_id, book_id)`.
- Compute a moving sum of three order items: the current one and the two before it
  (`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`) over `quantity`.
- Make a running total of salaries by hire date. What does the last value tell you?
- Take the `ROWS` example with `ORDER BY order_id` only and replace `ROWS` by `RANGE`. What changes for order 1?

</TryThis>

**Dialect note:** Running totals and `ROWS` frames work the same in PostgreSQL, SQLite (3.25 or newer) and
MySQL (8.0 or newer), including the default frame with its peers and the `LAST_VALUE` trap.

**Takeaway:** With `ORDER BY` inside `OVER`, an aggregate becomes a running total over the rows up to the
current one, and ties share a value. A frame such as `ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING` chooses
exactly which rows are used, which gives moving averages and lets `LAST_VALUE` see the end of the partition.
