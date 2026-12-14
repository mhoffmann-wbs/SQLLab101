<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

So far every query returned one result row for each row it kept. Often you want a single answer instead:
how many books are there, how many copies are in stock, what does the cheapest one cost?
**Aggregate functions** take many rows and return **one value**: `COUNT`, `SUM`, `AVG`, `MIN` and `MAX`.

<StepPlayer sql={examples.stats} start="select" />

There is no WHERE here, so the database keeps all 16 books. Look at the SELECT step: the 16 rows go in, and
exactly one row comes out. **books** counts the rows, **copies** adds up the stock, **cheapest** and
**dearest** pick the smallest and the largest price.

## `COUNT(*)` and `COUNT(column)` are not the same

`COUNT(*)` counts rows. `COUNT(price)` counts only the rows where price has a value. Every aggregate
except `COUNT(*)` skips NULL:

<StepPlayer sql={examples.counts} start="select" />

All 16 books are counted, but only 15 have a price: "The Weather Book" has none. And only 15 have a
category: "Untitled Draft" has none. To count the rows that have a value in a column, count that column.

## The average ignores NULL, too

<StepPlayer sql={examples.average} start="result" />

`AVG(price)` adds up the 15 prices and divides by **15**, not by 16. The book without a price doesn't
count as a price of 0, it isn't in the average at all. The same goes for `SUM`, `MIN` and `MAX`. If every
value is NULL, or there are no rows, they return NULL. Only `COUNT` returns 0 then.

<TryThis>

- Click **Change the query** and add `MAX(stock)` to the first example. Which number do you expect?
- Compare `COUNT(*)` with `COUNT(DISTINCT category_id)`. How many different categories do the books use?
- Add `WHERE price > 15` to the first query. Which numbers change, and why?
- Calculate by hand: the sum of all prices divided by 16. Is it the same as `AVG(price)`?

</TryThis>

Run it yourself on the real database:

<SqlPanel snippet={examples.stats} />

## Aggregates don't work in WHERE

You might want the books that cost more than the average. It looks natural to write it like this, but the
database refuses. Run it and read the error:

<SqlPanel snippet="SELECT title FROM books WHERE price > AVG(price)" />

WHERE decides which rows get into the calculation, so it runs before any aggregate can be computed. The
next two modules show where the filter on an aggregate goes instead.

**Dialect note:** PostgreSQL prints `AVG` with many decimals, SQLite as a regular decimal number. Wrap it in
`ROUND(…, 2)` and they agree.

<SqlPanel snippet={examples.average} />

**Takeaway:** an aggregate turns many rows into one value. `COUNT(*)` counts rows; every other aggregate
(and `COUNT(column)`) ignores NULL. You can't use an aggregate in WHERE.
