<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const diff = 'SELECT title, price, price - (SELECT AVG(price) FROM books) AS diff FROM books';
	const maxPrice = 'SELECT title, price FROM books WHERE price = (SELECT MAX(price) FROM books)';
	const manyRows = {
		sql: 'SELECT title FROM books WHERE price = (SELECT price FROM books WHERE stock = 0)',
		features: ['scalarSubqueryRows']
	};
</script>

Which books cost more than average? You can't write `WHERE price > AVG(price)`: as you saw in chapter 6,
aggregates are not allowed in WHERE. But you can work it out in two steps: first compute the average, then
compare. SQL lets you do both in one query. Put a complete query in parentheses where a value is expected.
That is a **scalar subquery**: "scalar" means it gives exactly one value.

<StepPlayer sql={examples.aboveAverage} start="subquery" />

The subquery runs first, on its own. It gives one value: the average of the 15 known prices, about 16.67
(book 16 has no price, and AVG skips NULL). Then the outer WHERE compares each price with that value. 6
books stay. "The Weather Book" has price NULL, so the comparison gives NULL and the row is removed.

## Anywhere one value fits

A subquery is not limited to WHERE. Wherever a single value is allowed, you can put one, also in SELECT.
Here every book shows how far its price is from the average:

<SqlPanel snippet={diff} />

The subquery is computed once, and every row uses the same number. Or find the most expensive book:

<SqlPanel snippet={maxPrice} />

This also works if two books share the top price: both are returned, because the comparison is `=` with
the maximum, not "the first one".

<TryThis>

- Find the cheapest book with `MIN(price)`.
- Which employees earn more than the average `salary` in `employees`?
- Which books were published in the same year as the newest book? Use `MAX(published_year)`.
- Remove the parentheses around the subquery. What does the error say?

</TryThis>

**Dialect note:** A subquery used as one value must give at most one row. This one gives three, because
three books have `stock = 0`:

<SqlPanel snippet={manyRows} />

PostgreSQL and MySQL report an error. SQLite quietly takes the first row and answers "A Map of Tea", so a
mistake can go unnoticed. If you mean a list of values, use `IN`, which is the next module.

**Takeaway:** A scalar subquery is a query in parentheses that gives one value, and it runs before the
outer query uses it. That lets you compare with an aggregate (`price > (SELECT AVG(price) …)`) even though
WHERE can't contain one directly. Make sure it returns at most one row.
