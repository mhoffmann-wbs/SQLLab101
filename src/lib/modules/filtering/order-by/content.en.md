<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

A table has no built-in order. Without **ORDER BY**, the database may return the rows in any order, and
that order can change from one run to the next. If the order matters, you have to ask for it.

<StepPlayer sql={examples.priceDesc} start="orderBy" />

`ORDER BY price DESC` sorts from the highest to the lowest price. `ASC` (ascending, small to large) is the
default, so you can leave it out. For text, ASC means A to Z, and for dates, oldest first. ORDER BY comes
after WHERE and before LIMIT: first the database filters, then it sorts the rows that are left.

## Several sort keys

If two rows have the same value, the next key decides. Each key has its own direction:

<StepPlayer sql={examples.twoKeys} start="orderBy" />

The books are grouped by category (1, 2, 3, 4), and inside each category the most expensive book comes first.

## Sort by something you don't show

You can sort by a column that is not in the SELECT list. Step through the query below and look at the extra
column marked as a **sort key**: it is only there to decide the order and is dropped from the result.

<StepPlayer sql={examples.hiddenKey} start="orderBy" />

## Ties need a tie-breaker

Many books have the same stock. Which of the three sold-out books comes first? SQL does not promise
anything, and different databases do differ: run `SELECT title, stock FROM books ORDER BY stock DESC` in
PostgreSQL and SQLite and the sold-out books appear in a different order. Add a column that is unique, usually
`id`, as the last key, and the order is the same everywhere. Try it on the real databases first: run this,
then switch the dialect in the header and run it again.

<SqlPanel snippet="SELECT title, stock FROM books ORDER BY stock DESC" />

With `id` as the last key, the order is fixed:

<StepPlayer sql={examples.ties} start="orderBy" />

## Alias and position

ORDER BY may use the name you gave a column with `AS`. (WHERE can't, because it runs before SELECT.) You can
also give the position of the column in the SELECT list, but a name is easier to read and survives a change
of the column list.

<StepPlayer sql={examples.alias} start="orderBy" />

<SqlPanel snippet="SELECT title, ROUND(price * 0.9, 2) AS sale FROM books WHERE price IS NOT NULL ORDER BY 2 DESC, id" />

<TryThis>

- Change `DESC` to `ASC` in the first example. What is at the top now?
- Sort the customers by `country`, then by `joined_on DESC`.
- In the SQL panel under “Ties”, add `, id` to the ORDER BY and run it in both dialects. Do the books with stock 0 stay in the same order now?
- Sort the employees by `salary DESC` and show only the top three with `LIMIT 3`.
- Sort the books by a column you don't select, for example by `author_id`.

</TryThis>

## Where does NULL go?

"The Weather Book" has no price. When you sort by price, the database has to put the NULL somewhere:

<StepPlayer sql={examples.nulls} start="orderBy" />

Switch the dialect in the header and watch the last step. PostgreSQL treats NULL as larger than every
value, so it comes last in ascending order and **first** in descending order. SQLite and MySQL treat NULL
as smaller than every value: first in ascending order, last in descending order.

**Dialect note:** you decide yourself with `NULLS FIRST` or `NULLS LAST` after a sort key. PostgreSQL and
SQLite accept it. MySQL does not know it. There you sort by `price IS NULL` first (FALSE comes before TRUE, so
the NULL rows go last), which works in all three databases.

<SqlPanel
snippet={{
		sql: 'SELECT title, price FROM books ORDER BY price NULLS LAST, id',
		mysql: 'SELECT title, price FROM books ORDER BY price IS NULL, price, id',
		features: ['nullOrder']
	}}
/>

**Takeaway:** without ORDER BY the order is not guaranteed. Use ASC or DESC per key, add a unique column as the
last key, and remember that where NULL goes depends on the database.
