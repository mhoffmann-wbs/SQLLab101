<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';

	const check = String.raw`SELECT id, title, price FROM books WHERE category_id = 2;
UPDATE books SET price = ROUND(price * 1.1, 2) WHERE category_id = 2;
SELECT id, title, price FROM books WHERE category_id = 2`;
	const two = String.raw`UPDATE books SET price = price - 2, stock = stock + 10 WHERE id = 3;
SELECT id, title, price, stock FROM books WHERE id = 3`;
	const all = String.raw`UPDATE books SET stock = 0;
SELECT COUNT(*) AS books_in_stock FROM books WHERE stock > 0`;
	const german = String.raw`SELECT id, title, stock FROM books
WHERE author_id IN (SELECT id FROM authors WHERE country = 'Germany');
UPDATE books SET stock = stock + 10
WHERE author_id IN (SELECT id FROM authors WHERE country = 'Germany');
SELECT id, title, stock FROM books
WHERE author_id IN (SELECT id FROM authors WHERE country = 'Germany')`;
	const same = String.raw`UPDATE books SET stock = stock WHERE id < 4`;
	const back = {
		sql: String.raw`UPDATE books SET stock = 0 WHERE id = 3 RETURNING id, title, stock`,
		mysql: String.raw`UPDATE books SET stock = 0 WHERE id = 3;
SELECT id, title, stock FROM books WHERE id = 3`,
		mysqlEquivalent: String.raw`UPDATE books SET stock = 0 WHERE id = 3;
SELECT id, title, stock FROM books WHERE id = 3`,
		features: ['returning']
	};
</script>

Prices change, stock runs out, a customer moves to another city. Sooner or later you need to change values that are already in a table. **UPDATE** does that: it picks rows, exactly like WHERE does in a SELECT, and then sets new values in them.

```sql
UPDATE table SET column = new_value WHERE condition
```

The new value can be calculated from the old one. Here the shop raises the price of every Science book by 10 percent:

<StepPlayer sql={examples.raise} start="update" />

Follow the steps. **UPDATE** shows the whole table. **WHERE** gives every row a verdict, and only the rows with TRUE will change. **SET** then writes the new values: a changed cell shows the old value struck through and the new one in bold. The other rows stay as they were. "The Weather Book" is a Science book without a price (NULL). NULL times 1.1 is still NULL, so it counts as changed but looks the same.

`ROUND(…, 2)` keeps the price at two decimals. Without it, SQLite can leave values such as 24.750000000000004 behind; see the dialect note.

<TryThis>

- Click **Change the query** and replace `1.1` with `0.9`. What happens to the prices?
- Change the condition to `WHERE price < 15`. Which rows are changed now? Why is the book without a price not among them?
- Add a second assignment: `SET price = ROUND(price * 1.1, 2), stock = stock + 1`.

</TryThis>

## Look before you change

UPDATE changes the data at once, and there is no undo button. So make a habit of running a SELECT with **the same WHERE** first. It shows exactly the rows you are about to change. Afterwards, check the result the same way:

<SqlPanel snippet={check} fresh />

The panel runs three statements and shows one result for each: the 4 Science books as they are, the message that 4 rows were changed, and the 4 books again with new prices. Run it a second time: it starts from the original data again, so you get the same numbers. Panels that change data work on a scratch copy and never touch the lessons database.

## Several columns, old values

Separate several assignments with commas. Every expression on the right-hand side is calculated from the **old** row, before anything is written:

<SqlPanel snippet={two} fresh />

"A Map of Tea" costs 9.99 and has 0 in stock. After the UPDATE it costs 7.99 and has 10 in stock. You can also use one column to calculate another, for example `SET stock = stock + 5, price = price + stock * 0.1`: the `stock` in the price formula is the old value.

## Without WHERE, every row changes

Leave out the WHERE and the condition is "always true":

<SqlPanel snippet={all} fresh />

All 16 books get stock 0, and the count afterwards is 0. A forgotten WHERE is one of the most common mistakes with UPDATE, and it is why you run the SELECT first. In the step-through above, delete the WHERE from the query and look at the steps: the WHERE step is gone and the explanation says that every row is changed.

## Pick rows with a subquery

The condition can use a subquery. Here every book by a German author gets 10 more copies in stock:

<SqlPanel snippet={german} fresh />

The inner query finds the authors from Germany (2 and 6). The UPDATE changes 4 books: the numbers 4, 2, 1 and 5 become 14, 12, 11 and 15.

**Dialect note:** a few details differ between the dialects.

- **Rows changed:** if a row already has the value you set, PostgreSQL and SQLite still count it. MySQL counts only the rows whose values really change and reports "Rows matched: 3 Changed: 0" for the query below.
- **RETURNING:** PostgreSQL and SQLite can give the changed rows back right in the UPDATE. MySQL has no RETURNING; run a SELECT afterwards.
- **Assignments in one SET:** PostgreSQL and SQLite calculate every expression from the old row. MySQL works from left to right and uses values that are already updated: with `SET a = a + 1, b = a` the column `b` gets the new `a`. Avoid depending on this.
- **Decimals:** `price * 1.1` is rounded to two decimals in PostgreSQL and MySQL because `price` is NUMERIC(10,2). SQLite stores the full result, for example 24.750000000000004 instead of 24.75. That is why the example rounds.
- **Aliases:** `UPDATE books b SET …` is a syntax error in SQLite. Write `UPDATE books AS b SET …`, which works everywhere.

<SqlPanel snippet={{ sql: same, features: ['updateCount'] }} fresh />

<SqlPanel snippet={back} fresh />

**Takeaway:** UPDATE … SET … WHERE changes the rows that WHERE picks, and the new values can be calculated from the old ones. Without WHERE, every row changes. Run a SELECT with the same WHERE first.
