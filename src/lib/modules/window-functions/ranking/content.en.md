<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const topNull = 'WITH ranked AS (SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) AS r FROM books WHERE price IS NOT NULL) SELECT title, category_id, price FROM ranked WHERE r = 1';
	const ntile = 'SELECT name, salary, NTILE(3) OVER (ORDER BY salary DESC) AS band FROM employees';
	const groups = 'SELECT category_id, COUNT(*) AS n, RANK() OVER (ORDER BY COUNT(*) DESC) AS r FROM books GROUP BY category_id';
	const nulls = {
		sql: 'SELECT title, price, RANK() OVER (ORDER BY price DESC) AS r FROM books',
		features: ['nullOrder']
	};
</script>

Which book is the newest? And the second newest? To rank rows you need two things: an order, and a way to
number the rows in it. The order goes into the `OVER` clause: `OVER (ORDER BY published_year DESC)` means
"count in this order". Three functions do the counting, and they differ only in how they treat **ties**.

<StepPlayer sql={examples.newest} start="window" />

Look at the OVER step. The books are sorted by year, newest first. "The Weather Book" (2025) is alone at the
top and gets 1 from all three functions. Then two books share the year 2024:

- `ROW_NUMBER()` never repeats a number: 2 and 3. With a tie, which row gets the lower number would be
  arbitrary, so the example adds `id` as a tie-breaker.
- `RANK()` gives tied rows the same number and then skips: 2 and 2, and the next number is 4. The two books
  from 2023 both get 4, and the next one, from 2022, gets 6.
- `DENSE_RANK()` also gives tied rows the same number but doesn't skip: 2 and 2, then 3 for 2023 and 4 for 2022.

So for the six newest books you get ROW_NUMBER 1, 2, 3, 4, 5, 6, RANK 1, 2, 2, 4, 4, 6 and DENSE_RANK
1, 2, 2, 3, 3, 4.

## Top N per group

Add `PARTITION BY` and the counting starts over in every partition. That is the classic recipe for "the best
book in each category": rank inside the categories, then keep rank 1. As you learned in the last module, you
can't filter on a window function directly, so the ranking goes into a CTE.

<SqlPanel snippet={topNull} />

Five rows: "Quiet Engines" for Fiction (18.00), "Cells and Circuits" for Science (29.90), "The Glass Archive"
for History (21.00), "Bread and Time" for Cooking (24.00) and "Untitled Draft", the book without a category,
as the top of its own partition. The query ignores books without a price (`WHERE price IS NOT NULL`). Why
that matters is in the dialect note below.

## NTILE: equal-sized buckets

`NTILE(n)` doesn't rank, it cuts the ordered rows into n buckets of about the same size.

<SqlPanel snippet={ntile} />

Seven employees in 3 buckets: sizes 3, 2 and 2. The extra row goes to the first bucket. Band 1 holds the
three best paid, Clara Brandt, Felix Wagner and Julia Novak.

## Ranking groups

Window functions run after GROUP BY, so they can rank the groups themselves:

<SqlPanel snippet={groups} />

The categories are ranked by their number of books: Fiction is 1st with 5 books, Science 2nd with 4. History
and Cooking both have 3 books and share rank 3, so the group without a category, with one book, is 5th: RANK
skips, as before.

<TryThis>

- Show the three newest books of every category: `ROW_NUMBER()` with `PARTITION BY`, a CTE and `WHERE n &lt;= 3`.
- Rank the customers by their number of orders.
- Change `RANK` to `DENSE_RANK` in the top-per-category query. Does anything change? Why, or why not?
- Rank the employees by salary within their `role`.

</TryThis>

**Dialect note:** The ranking functions are the same in all three dialects, but sorting NULLs is not. Run
this on each dialect:

<SqlPanel snippet={nulls} />

PostgreSQL treats NULL as larger than every value, so in a descending ranking "The Weather Book", the book
without a price, is rank 1. SQLite and MySQL put it last, as rank 16. That also changes the top book of
category 2 if you leave out `WHERE price IS NOT NULL` in the query above: in PostgreSQL it would be "The
Weather Book". To get the same result everywhere, filter the NULLs out first, or write
`ORDER BY price DESC NULLS LAST` inside OVER (PostgreSQL and SQLite; MySQL has no `NULLS LAST`, but already
puts NULL last in a descending order).

**Takeaway:** `ORDER BY` inside `OVER` sets the order to count in. `ROW_NUMBER` numbers every row
differently, `RANK` gives ties the same number and skips ahead (1, 2, 2, 4), `DENSE_RANK` doesn't skip
(1, 2, 2, 3). With `PARTITION BY` the ranking starts over per group, and a CTE with `WHERE r = 1` gives
the top row of each group.
