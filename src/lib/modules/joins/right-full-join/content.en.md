<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const swapped = 'SELECT b.title, c.name AS category FROM categories c LEFT JOIN books b ON b.category_id = c.id ORDER BY c.id, b.id';
</script>

LEFT JOIN keeps the lonely rows of the left table. **RIGHT JOIN** is its mirror image: it keeps every row of
the right table, and fills the left columns with NULL where nothing matches.

<StepPlayer sql={examples.right} start="join" />

Here `books` is on the left and `categories` on the right. Poetry has no books, so it stays and the book
columns are filled with NULL. The result has 16 rows: 15 books with a category, plus Poetry.

Look closely: the Untitled Draft does not appear. It has no category, and a RIGHT JOIN keeps unmatched
rows only from the right side.

A RIGHT JOIN is just a LEFT JOIN with the tables swapped. This query gives the same rows:

<SqlPanel snippet={swapped} />

That is why many people never write RIGHT JOIN: they put the table they want to keep on the left and use
LEFT JOIN, so every query reads the same way.

## FULL JOIN: lonely rows from both sides

**FULL JOIN** keeps the lonely rows from both tables.

<StepPlayer sql={examples.full.sql} start="join" />

Now both lonely rows are there: the Untitled Draft with an empty category, and Poetry with an empty title.
That makes 17 rows: 15 matched pairs plus one lonely row from each side. A FULL JOIN is handy for
comparing two lists: what is in A only, what is in B only, and what is in both.

<TryThis>

- In the RIGHT JOIN, replace `RIGHT` with `LEFT`. Which row appears instead of Poetry, and which row disappears?
- Add `WHERE b.title IS NULL` to the FULL JOIN. Which lonely row is left?
- Add `WHERE c.name IS NULL` instead. Which one is left now?
- Which joins would give you the Untitled Draft but not Poetry?

</TryThis>

Run the FULL JOIN on the real database:

<SqlPanel snippet={examples.full} />

**Dialect note:** MySQL has no FULL JOIN. You build it from a LEFT JOIN and a RIGHT JOIN, glued together
with `UNION`, which removes duplicate rows. Switch the dialect to MySQL to see this form (the panel still
runs the PostgreSQL version). The step-by-step visual above only understands the plain `FULL JOIN`, so in
MySQL mode it shows the error MySQL would give. SQLite supports RIGHT and FULL JOIN since version 3.39.

**Takeaway:** `RIGHT JOIN` is a `LEFT JOIN` with the tables swapped. `FULL JOIN` keeps the unmatched rows of
both sides. MySQL has no `FULL JOIN`: use `LEFT JOIN … UNION … RIGHT JOIN`.
