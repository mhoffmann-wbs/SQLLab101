<script>
	import Lesson from './Lesson.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
</script>

A database keeps its data in **tables**. A table looks like a spreadsheet with strict rules: every
**row** is one thing (here: one book), every **column** is one detail about it (title, author, year,
price), and every **cell** holds exactly one value.

<Lesson />

<TryThis>

- Switch to **Row** and move across the table. Why does a whole line light up?
- Switch to **Column** and hover over a price. Which other cells belong to the same column?
- Two books have the same author. What tells them apart? Look at the column `id`.

</TryThis>

**Takeaway:** a row is one record, a column is one attribute, and the column `id` makes each row unique.
