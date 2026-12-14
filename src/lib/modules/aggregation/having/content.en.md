<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Which authors have written at least three books? You count books per author with GROUP BY, but the
condition is about the **count**, and the count only exists once the groups exist. WHERE runs before that
and can't see it (you saw the error in the first module). That's what **HAVING** is for: it filters
**groups** after they are formed.

<StepPlayer sql={examples.prolific} start="groupBy" />

Step to HAVING. The table now has **one row per group**: the author and the count that is being checked,
marked as new. In the **Condition** column, each group gets TRUE or FALSE, just like rows did in WHERE.
Only the groups with TRUE stay. Two of the seven authors have three books each, and SELECT turns those
two groups into the result.

## WHERE and HAVING together

They don't compete, they do different jobs. WHERE removes **rows** before grouping; HAVING removes
**groups** after it.

<StepPlayer sql={examples.whereAndHaving} start="where" />

First WHERE drops the books that are sold out. Then GROUP BY forms one group per author, and HAVING keeps
the groups whose copies add up to more than 10. The rule of thumb: if a condition is about a single row,
use WHERE; if it is about an aggregate of a group, use HAVING. WHERE is also cheaper, because it shrinks
the data before the grouping starts.

The order matters for the result. This query counts only the books over 15 per author:

<SqlPanel
snippet="SELECT author_id, COUNT(*) AS n FROM books WHERE price > 15 GROUP BY author_id HAVING COUNT(*) >= 2"
/>

Only the expensive books are counted, then the authors with at least two of them remain: two authors.
Without the WHERE, all 16 books would count, and every one of the seven authors would pass.

<TryThis>

- Click **Change the query** in the first example and change `>= 3` to `>= 2`. How many groups pass?
- Try `HAVING COUNT(*) = 2` and `HAVING COUNT(*) &lt; 3`. Which authors do you get?
- In the second example, remove the WHERE. Do the groups or their copies change?
- Group `orders` by `customer_id` and keep the customers with at least 3 orders.

</TryThis>

Run it yourself on the real database:

<SqlPanel snippet={examples.prolific} />

## Aliases in HAVING

It's tempting to give the count a name and use that name in HAVING. Whether that works depends on the
dialect:

<SqlPanel
snippet={{
		sql: 'SELECT author_id, COUNT(*) AS n FROM books GROUP BY author_id HAVING COUNT(*) >= 3',
		sqlite: 'SELECT author_id, COUNT(*) AS n FROM books GROUP BY author_id HAVING n >= 3',
		mysql: 'SELECT author_id, COUNT(*) AS n FROM books GROUP BY author_id HAVING n >= 3',
		features: ['aliasInHaving']
	}}
/>

**Dialect note:** HAVING runs before SELECT, so the alias `n` doesn't exist yet when HAVING is checked.
PostgreSQL follows that strictly and answers with an error. SQLite and MySQL are more generous and accept
the alias. Repeating the aggregate, `HAVING COUNT(*) >= 3`, works everywhere, so it is the safe habit.

**Takeaway:** WHERE filters rows before grouping, HAVING filters groups after it, and only HAVING can
use aggregates. Put a condition that is about single rows into WHERE.
