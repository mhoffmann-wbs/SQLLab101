<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import ColumnPicker from './ColumnPicker.svelte';
	import examples from './examples.ts';
</script>

A table has many columns, but you rarely need all of them. After **SELECT** you list the columns you
want, separated by commas, and **FROM** says which table they come from.

<StepPlayer sql={examples.picked} start="select" />

First the database takes the whole table (FROM), then SELECT keeps only the columns you named. The
result has exactly those columns, in the order you wrote them. A single `*` is a shortcut for "every
column, in the order they have in the table":

<StepPlayer sql={examples.all} start="select" />

Now try it yourself. Tick columns and watch the query change. The order in which you tick them is the
order in the SELECT list:

<ColumnPicker />

Writing the columns in a different order gives you the same data with the columns rearranged. The table
itself never changes; SELECT only decides what the result looks like:

<StepPlayer sql={examples.reordered} start="select" />

Run the query on the real database:

<SqlPanel snippet={examples.picked} />

<TryThis>

- Click **Change the query** and replace `price` with `prise`. What does the error say? Which name does it complain about?
- Swap the two columns so that `price` comes first. Does the order of the rows change as well?
- Write `SELECT *, price FROM books`. Is `price` there twice?
- Write `SELECT price, price FROM books`. Can you pick the same column twice?

</TryThis>

Use `*` to explore a table quickly. In real queries, name the columns you need: the result stays small, and
it does not change when someone adds a column to the table later.

**Dialect note:** the error for an unknown column is worded differently in each dialect. PostgreSQL says
`column "prise" does not exist`, SQLite says `no such column: prise`. Switch the dialect and run a
misspelled query to compare:

<SqlPanel snippet="SELECT title, prise FROM books" />

**Takeaway:** SELECT lists the columns of the result in the order you write them. `*` means all columns in table order.
