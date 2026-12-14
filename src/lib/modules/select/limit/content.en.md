<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
</script>

Sometimes you only want a peek: the first few rows, or the top three of a list. **LIMIT n** keeps only
the first n rows of the result. It is the very last step, after everything else has been done.

<StepPlayer sql={examples.firstThree} start="limit" />

**OFFSET m** skips m rows before LIMIT starts counting. With both you can page through a result: page 1
is `LIMIT 3`, page 2 is `LIMIT 3 OFFSET 3`, page 3 is `LIMIT 3 OFFSET 6`, and so on.

<StepPlayer sql={examples.page2} start="limit" />

There is a catch: "the first rows" only means something if the rows have an order. A table has no
built-in order, and without ORDER BY the database may return the rows in any order it likes. In practice
you often see the order they were stored in, but nothing promises it. That is why the examples above sort
with `ORDER BY id` first (chapter 3 explains sorting). `id` is unique, so every row has a fixed place and
every page is the same each time. Here is the same query without sorting, only useful for a quick look:

<StepPlayer sql={examples.unsorted} start="limit" />

LIMIT shines together with sorting: the three most expensive books. `NULLS LAST` makes sure that
"The Weather Book", which has no price, does not end up on top, and `, id` settles ties.

<SqlPanel snippet={examples.priciest} />

<TryThis>

- Click **Change the query** and change `LIMIT 3` to `LIMIT 5`. Which rows are new?
- Show the third page: `LIMIT 3 OFFSET 6`. Which ids do you get?
- What happens if the OFFSET is larger than the number of rows? Try `OFFSET 100`.
- Use `LIMIT 0`. Do you still get the column names?

</TryThis>

**Dialect note:** SQLite and MySQL (and PostgreSQL) understand `LIMIT n OFFSET m`. The SQL standard
spells it `OFFSET m ROWS FETCH FIRST n ROWS ONLY`. PostgreSQL accepts that, SQLite does not (it reports a syntax error),
and MySQL does not support it either, so use LIMIT if you want your query to run everywhere.

<SqlPanel
snippet={{
		sql: 'SELECT id, title FROM books ORDER BY id LIMIT 3',
		postgres: 'SELECT id, title FROM books ORDER BY id FETCH FIRST 3 ROWS ONLY',
		sqlite: 'SELECT id, title FROM books ORDER BY id LIMIT 3',
		mysql: 'SELECT id, title FROM books ORDER BY id LIMIT 3'
	}}
/>

**Takeaway:** LIMIT keeps the first n rows and OFFSET skips some first. Only an ORDER BY makes "first" well defined.
