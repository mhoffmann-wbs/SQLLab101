<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Dates are written `YYYY-MM-DD`, year first, like `2024-01-05`. That order has a nice side effect: dates
compare and sort correctly, even as plain text. Everything from June onwards:

<SqlPanel
snippet={"SELECT id, ordered_on FROM orders WHERE ordered_on >= '2024-06-01' ORDER BY ordered_on"}
/>

**This is the module where the dialect matters most.** PostgreSQL, SQLite and MySQL all handle dates in their
own way, so switch the dialect in the header and watch the SQL change in the examples below. The idea is
the same everywhere. Only the words differ.

## Taking a date apart

In which month was each order placed?

<StepPlayer sql={examples.month} start="result" />

Look at the **month** column. PostgreSQL has `EXTRACT(MONTH FROM ordered_on)`, MySQL has `MONTH(ordered_on)`,
and SQLite uses `strftime('%m', ordered_on)`, which returns text, so the example turns it into a number with
CAST. The same works for `YEAR` and `DAY`.

## Adding days

When is each order due, 7 days after the order date?

<StepPlayer sql={examples.due} start="result" />

In PostgreSQL, `ordered_on + 7` is simply the date 7 days later. SQLite needs `date(ordered_on, '+7 days')`,
and MySQL uses `DATE_ADD(ordered_on, INTERVAL 7 DAY)`.

Now the trap. SQLite does not complain if you write the PostgreSQL version. It gives you something, and it
is wrong. Switch to SQLite and run it:

<SqlPanel
snippet={{
		sql: 'SELECT id, ordered_on, ordered_on + 7 FROM orders',
		mysql: 'SELECT id, ordered_on, DATE_ADD(ordered_on, INTERVAL 7 DAY) FROM orders',
		features: ['addDays']
	}}
/>

In SQLite, every row says 2031. SQLite has no date type: it reads the text '2024-01-05' as the number 2024
and adds 7. A wrong answer without an error is the worst kind, so check the first rows of a date
calculation whenever you change dialect.

## Days between two dates

How many days did each customer belong to the shop by 1 January 2025?

<StepPlayer sql={examples.days} start="result" />

In PostgreSQL, one date minus another is the number of days. MySQL has `DATEDIFF(later, earlier)`. SQLite turns
both dates into day numbers with `julianday()`, subtracts them, and the example casts the result to a whole
number. Jonas Weber joined on 2024-12-01, so he has 31 days.

<TryThis>

- Change `7` to `30` in the due-date example.
- Show the year instead of the month: `EXTRACT(YEAR FROM ordered_on)`, `YEAR(…)`, or `strftime('%Y', …)`.
- Switch the dialect and compare the SQL of all three examples. What stays the same?
- Show only the orders of one month, using the month calculation in `WHERE`.

</TryThis>

You can run it on the real database:

<SqlPanel snippet={examples.due} />

Today's date has its own function. The result changes every day, so we don't use it in the examples:

<SqlPanel
snippet={{
		sql: 'SELECT CURRENT_DATE AS today',
		sqlite: "SELECT date('now') AS today",
		mysql: 'SELECT CURDATE() AS today',
		features: ['currentDate']
	}}
/>

**Dialect note:** `CURRENT_DATE` works in all three dialects (MySQL also has `CURDATE()`, SQLite also
`date('now')`). SQLite returns it as text, because it has no date type. Taking apart, adding days and counting days differ in all three dialects, as shown
above. If you move a query from one dialect to another, dates are the first place to look.

**Takeaway:** dates in `YYYY-MM-DD` sort and compare correctly. Taking a part out, adding days and
counting days between dates each have their own spelling per dialect, and in SQLite a wrong spelling can
give a wrong result without an error.
