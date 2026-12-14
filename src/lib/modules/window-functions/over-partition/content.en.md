<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const overAll = 'SELECT title, price, AVG(price) OVER () AS avg_all, price - AVG(price) OVER () AS diff FROM books';
	const inWhere = 'SELECT title FROM books WHERE price > AVG(price) OVER (PARTITION BY category_id)';
	const viaCte = 'WITH b AS (SELECT title, price, AVG(price) OVER (PARTITION BY category_id) AS avg_cat FROM books) SELECT title, price, avg_cat FROM b WHERE price > avg_cat';
</script>

`GROUP BY` squeezes every group into one row. You get the average price per category, but the books are
gone. What if you want each book **and** the average of its category next to it? Add `OVER (…)` after an
aggregate function and it becomes a **window function**: it is computed over a set of rows, the
**window**, but every row stays and gets the value in a new column.

<StepPlayer sql={examples.perCategory} start="window" />

Look at the OVER step. The rows are grouped by **Partition**, and the first column holds the window value:
every book of category 1 gets 15.06, every book of category 2 gets 21.47, and so on. `PARTITION BY
category_id` splits the rows into partitions, similar to groups. The average is taken inside each one.
Then SELECT adds the value to each row, and all 16 books are still there.

There are 5 partitions: categories 1 to 4, and one more for book 13, "Untitled Draft". It has no category,
and NULLs are put together in a partition of their own. Its average is its own price, 8. "The Weather
Book" has no price, so AVG skips it as usual and category 2 is averaged over its three other books.

## OVER (): the whole table is one window

Leave the parentheses empty and there is no partition: all rows form one window.

<SqlPanel snippet={overAll} />

Every row gets the average price of all books, 16.67, and `diff` shows how far the book is from it. Do you
remember the scalar subquery from chapter 8, `price - (SELECT AVG(price) FROM books)`? Same idea, written
differently. The window version gets more interesting once you add `PARTITION BY`.

## Where window functions run

Window functions are computed after FROM, WHERE, GROUP BY and HAVING, and before the final SELECT output,
ORDER BY and LIMIT. That is why the OVER step sits between FROM and SELECT in the player. The consequence:
at the time WHERE runs, the window values don't exist yet, so you can't filter on them directly.

<SqlPanel snippet={inWhere} />

That is an error. The fix is to compute the window value first, in a CTE (or a subquery in FROM), and
filter in the query around it:

<SqlPanel snippet={viaCte} />

The six books above their category's average: "Numbers in the Rain", "Quiet Engines", "Bread and Time",
"The Long Winter Market", "Cells and Circuits" and "The Glass Archive". These are exactly the books from the
correlated subquery in chapter 8, found a different way.

<TryThis>

- Show every book's share of its category's stock: `stock * 100.0 / SUM(stock) OVER (PARTITION BY category_id)`.
- Show every book with the number of books by the same author: `COUNT(*) OVER (PARTITION BY author_id)`.
- Show every employee's salary next to the highest salary in their `role`.
- Add a `GROUP BY` to one of your queries. What does the window function see now, the original rows or the groups?

</TryThis>

**Dialect note:** Window functions work in PostgreSQL, SQLite (since version 3.25) and MySQL (since 8.0) with
the same syntax. None of the three lets you filter on them directly, as the error above shows. Some other
databases have a `QUALIFY` clause for that. In PostgreSQL, SQLite and MySQL you use a CTE or a subquery in FROM.

**Takeaway:** An aggregate followed by `OVER (…)` is computed over a window of rows without removing any of
them. `PARTITION BY` splits the rows into separate windows, and `OVER ()` uses the whole table. Window
functions run after WHERE and GROUP BY, so to filter on one, compute it in a CTE first.
