<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const all = 'SELECT country FROM authors UNION ALL SELECT country FROM customers';
	const label = "SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'customer' FROM customers";
	const types = {
		sql: 'SELECT name FROM authors UNION SELECT CAST(born_year AS TEXT) FROM authors',
		sqlite: 'SELECT name FROM authors UNION SELECT born_year FROM authors',
		mysql: 'SELECT name FROM authors UNION SELECT born_year FROM authors',
		features: ['unionTypes']
	};
</script>

A JOIN puts tables side by side: the result gets more columns. UNION does the opposite. It puts two
results on top of each other, so the result gets more rows. Each SELECT runs on its own first, then the
rows are stacked.

<StepPlayer sql={examples.countries} start="setop" />

The authors give 8 rows, the customers 10, so 18 rows are stacked. UNION then removes duplicates, just
like DISTINCT does. Germany and the UK show up several times, and 9 different countries stay.

## UNION ALL keeps everything

Add ALL and nothing is removed:

<SqlPanel snippet={all} />

All 18 rows are there. UNION ALL is also faster, because the database doesn't have to compare rows. Use
it when duplicates can't happen or when you want them.

## Rules for the two queries

- Both queries need the **same number of columns**.
- The column names come from the **first** query.
- Columns are matched by **position**, not by name: the first column with the first, the second with the
  second.

A label column that shows where each row came from is a common use. The second query doesn't need an
alias, the name `kind` comes from the first one:

<SqlPanel snippet={label} />

<TryThis>

- List every place you have: `customers.city` UNION `authors.country`. Can you spot the NULL in the result?
- Give one query two columns and the other one column. What does the error say?
- Build a list of all people in the database: authors, customers and employees. That takes three SELECTs and two UNIONs.
- Swap the two queries of the label example. Which column names do you get now?

</TryThis>

**Dialect note:** PostgreSQL wants the same kind of value in each column. Stacking names (text) and birth
years (numbers) fails there with "UNION types text and integer cannot be matched", so the PostgreSQL
version casts the years to text. SQLite and MySQL accept the mix. Either way you get 16 rows: 8 names and
7 different years, plus one NULL for the author without a birth year.

<SqlPanel snippet={types} />

**Takeaway:** UNION stacks two results: same number of columns, names from the first query, matched by
position. UNION removes duplicates, UNION ALL keeps every row and is faster. Later in this chapter you
sort and limit a combined result.
