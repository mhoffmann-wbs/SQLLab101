<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

NULL doesn't only trip up WHERE. It also spreads through calculations: anything you compute from an
unknown value is unknown too. How much is the stock of each book worth?

<StepPlayer sql={examples.spread} start="result" />

Look at "The Weather Book" in the new **stock_value** column. Its stock is 0, and 0 times anything is 0,
yet the result is NULL. SQL doesn't reason about the numbers: one NULL in a calculation makes the whole
result NULL. The same happens with `+`, `-`, `/` and with joining texts with `||`.

## COALESCE: the first value that is not NULL

**COALESCE** takes a list of values and returns the first one that is not NULL. With a fixed value at
the end, it fills the gaps:

<StepPlayer sql={examples.label} start="result" />

Lucas Martin and Jonas Weber now get "unknown" in the **place** column. Everyone else keeps their city,
because their city is the first value that is not NULL.

The list can be longer than two, and the values can be columns. If the city is missing, fall back to the
country:

<StepPlayer sql={examples.fallback} start="result" />

COALESCE doesn't change the table. It only decides what your result shows. The value you put in should
have the same type as the column: a text for a text column, a number for a number column.

<TryThis>

- In the stock example, write `COALESCE(price, 0) * stock`. What does "The Weather Book" get now?
- Change `'unknown'` to `'-'` in the second example.
- Add a third value: `COALESCE(city, country, 'nowhere')`. Does it ever get used? Why not?
- Show every book with its `category_id`, and `0` where the category is missing.

</TryThis>

You can run it on the real database:

<SqlPanel snippet={examples.label} />

## Joining texts with NULL

`||` behaves like arithmetic: one NULL part makes the whole text NULL. `CONCAT()` is different, and here
the dialects disagree. In PostgreSQL and SQLite, CONCAT skips NULL parts. In MySQL, CONCAT returns NULL
as soon as one part is NULL, so you need COALESCE there too.

<SqlPanel
snippet={{
		sql: "SELECT name, name || ' from ' || city AS with_bars, CONCAT(name, ' from ', city) AS with_concat FROM customers",
		mysql: "SELECT name, CONCAT(name, ' from ', city) AS with_concat FROM customers",
		mysqlEquivalent: "SELECT name, name || ' from ' || city AS with_concat FROM customers",
		features: ['concat', 'concatNull']
	}}
/>

**Dialect note:** COALESCE works in all three dialects. SQLite and MySQL also have `IFNULL(a, b)`, which
is COALESCE with exactly two values. PostgreSQL doesn't know IFNULL, so COALESCE is the one to remember.

**Takeaway:** a calculation with NULL gives NULL. `COALESCE(a, b, …)` returns the first value that is not
NULL, so you can put a default value in place of the gaps.
