<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

A table often holds far more rows than you need. **WHERE** works like a sieve: the database takes
every row, checks the condition for it, and keeps the row only if the answer is **TRUE**.

<StepPlayer sql={examples.cheap} start="where" />

Look at the **Condition** column: each book gets TRUE or FALSE. One book gets **NULL** instead.
"The Weather Book" has no price yet, so the database can't say whether it costs less than 15.
WHERE keeps only TRUE, so that book is dropped too. Chapter 4 explains NULL in detail.

Notice the order of the steps, too. You write SELECT first, but the database filters the rows first
and only then picks the columns.

<TryThis>

- Click **Change the query** and replace `15` with `20`. How many books stay now?
- Try `>=` instead of `<`. Is "The Weather Book" back? Why not?
- Find the books that are sold out: `WHERE stock = 0`.
- Write `<>` (not equal) instead of `<`. Do you get exactly the rows that were removed before?

</TryThis>

The comparison operators are `=`, `<>` (not equal; `!=` works too), `<`, `<=`, `>` and `>=`.
Text values go in **single quotes**. Here is a WHERE on text that you can run on the real database:

<SqlPanel snippet={examples.berlin} />

**Dialect note:** in PostgreSQL and SQLite, `'berlin'` does not match `'Berlin'`. MySQL ignores
upper and lower case by default, so there it matches. Switch the dialect at the top and compare.

<SqlPanel
snippet={{
		sql: "SELECT name, city FROM customers WHERE city = 'berlin'",
		features: ['textEquality']
	}}
/>

**Takeaway:** WHERE checks a condition for every row and keeps only the rows where it is TRUE.
FALSE and NULL are both filtered out.
