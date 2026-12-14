<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Prices, stock, totals: most tables are full of numbers, and you often need them in a different shape.
What does each book cost with 19 % VAT?

<StepPlayer sql={examples.gross} start="result" />

Look at the **gross** column. `price * 1.19` gives a number with many decimals, and **ROUND(x, 2)** cuts
it down to 2. The second value is the number of decimals you keep. `ROUND(x)` alone rounds to a whole
number. "The Weather Book" has no price, so its gross is NULL too: a calculation with NULL gives NULL.

## Dividing: whole numbers or decimals?

How many boxes of 4 copies can you fill from the stock?

<StepPlayer sql={examples.boxes} start="result" />

Compare the two new columns. `stock / 4` divides two whole numbers, and PostgreSQL and SQLite then return
a whole number: 7 / 4 is 1, the rest is cut off. That is the number of **full** boxes. `stock / 4.0` has a
decimal number in it, so the answer keeps its decimals: 1.75. If you want decimals, make one side a
decimal number.

## CAST: changing the type

**CAST(value AS type)** converts a value into another type. Here is a price as a whole number:

<StepPlayer sql={examples.whole} start="result" />

Which dialect are you in? Switch it in the header and watch the **whole** column. For "The Silent Shore"
(14.90) PostgreSQL and MySQL give 15, because they round to the nearest whole number. SQLite gives 14: it
cuts the decimals off. The same CAST, two different answers. If you mean "round", write `ROUND()`
yourself and you get the same result everywhere.

## One more trap: the rounding itself

"Numbers in the Rain" costs 22.50. Its gross price is 22.50 * 1.19 = 26.775, exactly halfway between
26.77 and 26.78. Switch the dialect in the step player above and watch that row in the
first example: PostgreSQL and MySQL show 26.78, SQLite shows 26.77. They calculate differently:
PostgreSQL and MySQL use exact decimals, SQLite uses binary floating point numbers, which can't store 26.775
exactly. A few other rows differ in the same way.

<TryThis>

- Change `ROUND(price * 1.19, 2)` to `ROUND(price * 1.19)`. What disappears?
- Divide by 5 instead of 4 in the boxes example.
- Write `stock / 4.0` as `stock * 1.0 / 4`. Does it still give decimals?
- Switch the dialect and look at the **whole** column again. Which books differ?

</TryThis>

You can run it on the real database:

<SqlPanel
snippet={{
		sql: 'SELECT title, price, ROUND(price * 1.19, 2) AS gross FROM books WHERE id IN (2, 5, 8)',
		features: ['roundFloat']
	}}
/>

## Dialect differences

Three differences from this page, in one place. Division of whole numbers:

<SqlPanel
snippet={{
		sql: examples.boxes,
		mysqlEquivalent: 'SELECT title, stock, ROUND(stock / 4.0, 4) AS boxes, ROUND(stock / 4.0, 4) AS exact FROM books',
		features: ['integerDivision']
	}}
/>

CAST from decimal to whole number:

<SqlPanel snippet={examples.whole} />

**Dialect note:** in MySQL, `/` always gives a decimal, and `DIV` is the whole-number division. MySQL writes
`CAST(x AS SIGNED)` where the others write `INTEGER`. For money, PostgreSQL and MySQL keep exact decimals;
SQLite doesn't, so tiny rounding differences can appear. PostgreSQL also prints the price with two decimals
(14.90) where SQLite prints 14.9.

**Takeaway:** `ROUND(x, n)` keeps n decimals. Dividing two whole numbers may cut off the decimals, so use a
decimal number when you need them. CAST changes the type, but it may round or cut off depending on the dialect.
