<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
</script>

SELECT can do more than copy columns. Anything you can calculate from the values of a row is allowed:
`price * 1.19` adds 19 % tax, `stock * price` gives the value of the copies on the shelf. This
is called an **expression**, and the database evaluates it once for every row.

<StepPlayer sql={examples.withTax} start="select" />

Look at the new column. Its values are computed row by row, and the stored table is not changed at
all. "The Weather Book" has no price (NULL), and NULL times anything is NULL, so its result is NULL too.

**AS** gives the new column a name, an **alias**. Without it the engine picks a name itself, and
the choices differ: PostgreSQL calls an unnamed expression `?column?`, SQLite uses the expression text
(`stock * price`). Compare the two versions:

<StepPlayer sql={examples.unnamed} start="result" />

<StepPlayer sql={examples.stockValue} start="result" />

An alias only exists in the result, and you can use it to rename plain columns too:
`SELECT title AS book FROM books`.

Dividing needs care. When both numbers are whole numbers, PostgreSQL and SQLite throw the remainder
away: `stock / 4` counts how many full boxes of 4 you can fill.

<StepPlayer sql={examples.boxes} start="result" />

Use the dialect switch at the top and look at the `boxes` column again: MySQL keeps the decimals, so
`7 / 4` gives `1.75` instead of `1` (MySQL itself prints it as `1.7500`). If you want decimals everywhere, divide by `4.0`.

**ROUND(x, n)** rounds to n decimal places. You can put one expression inside another:

<SqlPanel snippet={examples.perPerson} />

Texts can be joined, too. `||` glues strings together; numbers like `published_year` are converted to text
on the way:

<SqlPanel
snippet={{
		sql: examples.label,
		mysql: "SELECT CONCAT(title, ' (', published_year, ')') AS label FROM books",
		features: ['concat']
	}}
/>

<TryThis>

- Click **Change the query** in the tax example and replace `1.19` with `1.07`. Which column changes, and which does not?
- Take away `AS price_with_tax`. What is the new column called now, and does it depend on the dialect?
- Calculate the total value of the stock: `stock * price AS stock_value`. Which books are worth 0, and why is one value empty (NULL)?
- Replace `stock / 4` with `stock / 4.0`. What changes in PostgreSQL and in SQLite?

</TryThis>

**Dialect notes:** `||` joins strings in PostgreSQL and SQLite. In MySQL, `||` means OR by default, so you
write `CONCAT(…)` there. `CONCAT` also works in PostgreSQL and SQLite. And a division of two whole numbers
gives whole numbers in PostgreSQL and SQLite but decimals in MySQL:

<SqlPanel
snippet={{
		sql: 'SELECT title, stock, stock / 4 AS boxes FROM books',
		features: ['integerDivision']
	}}
/>

**Takeaway:** SELECT can calculate: every expression is evaluated per row, and AS gives its result column a name.
