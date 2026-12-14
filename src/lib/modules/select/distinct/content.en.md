<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
</script>

Some columns repeat their values again and again. Ten customers live in only four countries. If you
ask for the country of every customer, you get ten rows. **DISTINCT** after SELECT removes the repeats, so
each different result row stays exactly once.

<StepPlayer sql={examples.countries} start="distinct" />

The order of the steps matters: the database first picks the columns (SELECT), and only then removes
rows that have become identical (DISTINCT). Customers with the same country look the same once all other
columns are gone.

DISTINCT applies to the **whole row** of the result, not to a single column. With two columns, a row is a
duplicate only if both values match another row:

<StepPlayer sql={examples.pairs} start="distinct" />

The pair `Germany, Berlin` appears once, though two customers live in Berlin. There are also two customers without a city (NULL). They
stay two rows here because one is in Germany and the other in France: their pairs are different.

What about NULL? Normally two NULLs are never equal, but DISTINCT treats them as the same value:

<StepPlayer sql={examples.cities} start="distinct" />

Two customers have no city, yet NULL shows up only once in the result. Run it on the real database:

<SqlPanel snippet={examples.cities} />

<TryThis>

- Click **Change the query** and remove `DISTINCT`. How many rows do you get now? And with it?
- Use `SELECT DISTINCT country, city FROM customers`. Why do you get 8 rows although there are only 4 countries?
- Try `SELECT DISTINCT country, city, name FROM customers`. Why does DISTINCT no longer remove anything?
- Does the order of the rows stay the same between PostgreSQL and SQLite? Switch the dialect and compare.

</TryThis>

**Dialect note:** DISTINCT does not promise any order. Without ORDER BY the rows may come back in
a different order in each dialect, even though they are the same rows. Chapter 3 shows how to sort.

**Takeaway:** DISTINCT keeps each different result row once. It compares whole rows, and it treats NULLs as equal.
