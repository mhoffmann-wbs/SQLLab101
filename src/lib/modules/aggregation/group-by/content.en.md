<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

One number for the whole table is a start. Usually you want one number **per something**: books per
category, customers per country. **GROUP BY** sorts the rows into groups of equal values, and then every
aggregate works once per group.

<StepPlayer sql={examples.perCategory} start="groupBy" />

Look at the **Group** column in the GROUP BY step: the rows are pulled together so that all books with the
same `category_id` share a number and a colour. Step on to SELECT. Each group becomes exactly **one** result
row, and `COUNT(*)` counts the rows of that group.

The last group is the books without a category. NULL doesn't match anything, but GROUP BY still puts all
NULLs together into one group of their own: here "Untitled Draft" is the only book in it.

## Another column to group by

The column you group by doesn't have to be a number, and you can sort the groups afterwards. Customers per
country, the largest group first:

<StepPlayer sql={examples.perCountry} start="groupBy" />

Germany has 5 customers, the UK 3, France and Italy 1 each. Notice that ORDER BY comes after GROUP BY: it
sorts the finished groups, and that is why it may use the aggregate's alias **customers**. Without an
ORDER BY, the order of the groups is not defined. Your database may show them in a different order than
the visualisation.

Several aggregates can work on the same groups:

<StepPlayer sql={examples.perStatus} start="select" />

For each order status you get the number of orders and the earliest order date.

<TryThis>

- Click **Change the query** and group the books by `year` instead. How many groups are there?
- Group `orders` by `customer_id`. Which customer has placed the most orders?
- In the first example, replace `COUNT(*)` with `COUNT(price)`. Which group gets a smaller number, and why?
- Add `AVG(price)` next to the count in the category example.

</TryThis>

Run it yourself on the real database:

<SqlPanel snippet={examples.perCategory} />

## What you can select

After grouping, a group has many rows, but the result has only one row for it. So every column in SELECT
must be either **one of the grouped columns** or **inside an aggregate**. Try to show a title next to the
category:

<SqlPanel
snippet={{
		sql: 'SELECT category_id, title FROM books GROUP BY category_id',
		features: ['bareColumns']
	}}
/>

A category has several titles, and SQL doesn't know which one you mean. If you want the titles of a group
in one cell, there is an aggregate for texts:

<SqlPanel
snippet={{
		sql: "SELECT category_id, STRING_AGG(title, ', ') AS titles FROM books GROUP BY category_id",
		sqlite: "SELECT category_id, GROUP_CONCAT(title, ', ') AS titles FROM books GROUP BY category_id",
		mysql: "SELECT category_id, GROUP_CONCAT(title SEPARATOR ', ') AS titles FROM books GROUP BY category_id",
		features: ['stringAgg']
	}}
/>

**Dialect note:** PostgreSQL and MySQL reject the first query with an error. SQLite doesn't: it quietly
takes the title from one row of each group, and you can't tell which. That looks like it works, but the
answer is arbitrary. Treat it as a mistake, in every dialect. Combining texts has a different name in each
dialect, see the panel above.

**Takeaway:** `GROUP BY` puts rows with equal values into groups, and the query returns one row per group.
NULL forms a group of its own. In SELECT you can only use the grouped columns and aggregates.
