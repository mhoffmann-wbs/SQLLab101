<script>
	import Lesson from './Lesson.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
</script>

A database keeps its data in **tables**. A table looks like a spreadsheet with strict rules: every
**row** is one thing (here: one book), every **column** is one detail about it (title, author, price),
and every **cell** holds exactly one value.

<Lesson />

<TryThis>

- Switch to **Row** and move across the table. Why does a whole line light up?
- Switch to **Column** and hover over a price. Which other cells belong to the same column?
- Books 1 and 4 have the same `author_id`. What still tells them apart?

</TryThis>

The table above is a real table in a small bookshop database that runs right here in your browser.
You ask a database for data with **SQL**. Press **Run** to see the whole `books` table:

<SqlPanel snippet="SELECT * FROM books;" />

**Takeaway:** a row is one record, a column is one attribute, and the column `id` makes each row unique.
