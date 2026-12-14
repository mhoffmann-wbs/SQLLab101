<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

You write a query starting with SELECT. The database doesn't **run** it starting with SELECT. Now that you
know every clause, here is a query that uses almost all of them. For each category with stock on the shelf:
how many books, and what is their average price? Only categories with at least two books, the biggest
first, three at most.

<StepPlayer sql={examples.everything} start="from" />

Step through it from the start and watch the table change at each step. The order you see is the order
the database works in:

1. **FROM** picks the table: 16 books.
2. **WHERE** removes single rows: the books that are sold out. 13 remain.
3. **GROUP BY** sorts the rows into groups, one per category.
4. **HAVING** removes whole groups: the category with only one book left is gone.
5. **SELECT** computes the output columns, one row per group, including the aggregates and the aliases.
6. **DISTINCT** (not used here) would remove duplicate result rows.
7. **ORDER BY** sorts the result rows.
8. **LIMIT** cuts the list off.

The order you write is different: `SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT`. SELECT
comes first on the page, but fifth in the run. Everything about "what is possible where" follows from this.

## What the order explains

**WHERE can't use aggregates.** At the WHERE step, no groups exist yet, so there is no count or average
to check. That's why HAVING has to exist.

**WHERE can't use an alias from SELECT.** The alias is created in step 5, but WHERE already ran in step 2.
**ORDER BY can**, because it runs after SELECT: in the example, `ORDER BY n DESC` uses the alias **n**.
Try the first one:

<SqlPanel snippet="SELECT title, price * 2 AS doubled FROM books WHERE doubled > 40" />

**Every clause only sees the result of the one before it.** After GROUP BY, only the grouped columns and
aggregates are left. That's why SELECT can't show a title next to a category.

<TryThis>

- Click **Change the query** and remove the WHERE. Which category comes back, and what happens to the
  count of category 2?
- Change `LIMIT 3` to `LIMIT 2`. Which group is cut off? Look at the order after step 7.
- Change `HAVING COUNT(*) >= 2` to `>= 5`. How many groups are left before ORDER BY?
- In ORDER BY, use the alias `avg_price` instead of `n`. Does it work? Why does it work here but not in
  WHERE?

</TryThis>

Run it yourself on the real database:

<SqlPanel snippet={examples.everything} />

**Dialect note:** the order is the same everywhere, but the databases differ in how strictly they enforce
it. SQLite is generous and accepts an alias from SELECT in WHERE for an ordinary expression (the panel
above works in SQLite). PostgreSQL and MySQL refuse it. For HAVING, PostgreSQL refuses an alias, while SQLite
and MySQL accept it. The safe habit is the same in all three: use the alias only in ORDER BY, and in
WHERE and HAVING write the expression out.

**Takeaway:** SQL runs FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT, in that order,
and not in the order you write it. A clause can only use what the earlier steps have produced.
