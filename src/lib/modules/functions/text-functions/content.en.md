<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

So far, every value in your result was copied from the table. A **function** takes a value, does
something with it and hands back a new one. Text functions change texts. Here is the most common one:
**UPPER** turns text into capital letters. Combined with **SUBSTR**, it makes a short code for every author.

<StepPlayer sql={examples.code} start="result" />

Look at the new **code** column. A function works **row by row**: it runs once for every row and only
sees the values of that row. The table itself stays as it is.

`SUBSTR(name, 1, 3)` means: from `name`, start at position 1 and take 3 characters. SQL counts positions
from 1, not from 0. Functions can be nested: the inner one (SUBSTR) runs first, and its result goes
into the outer one (UPPER).

## The everyday text functions

- `UPPER(x)` and `LOWER(x)`: capital or small letters
- `LENGTH(x)`: the number of characters
- `SUBSTR(x, start, length)`: a piece of the text
- `REPLACE(x, old, new)`: swaps every `old` for `new`
- `TRIM(x)`: removes spaces at both ends

**REPLACE** is handy for cleaning up. Remove the word "The " from the start of every title:

<StepPlayer sql={examples.shortTitle} start="result" />

Titles that don't contain "The " come back unchanged, because there is nothing to replace. "The Silent
Shore" becomes "Silent Shore".

You can also sort by a function. Which titles are the longest?

<StepPlayer sql={examples.longest} start="result" />

<TryThis>

- Change `UPPER` to `LOWER` in the first example.
- Take the first 5 letters of the author name: `SUBSTR(name, 1, 5)`. What happens with `SUBSTR(name, 6)` (no third value)?
- Replace `'The '` with `'A '` in the title example.
- Show every author name and `LENGTH(name)`. Who has the longest name?
- Run `SELECT TRIM('  hi  ')` and compare it with `SELECT LENGTH(TRIM('  hi  '))`.

</TryThis>

You can run it on the real database:

<SqlPanel snippet={examples.code} />

## Dialect differences

The basics work everywhere, but two details differ. **First**, getting the first characters: PostgreSQL
and MySQL have `LEFT(text, n)`, SQLite doesn't, so `SUBSTR(text, 1, n)` is the safe choice. **Second**,
`LENGTH` in MySQL counts bytes, not characters. A letter like "ü" takes two bytes, so `LENGTH('Müller')`
is 7 there. In MySQL, use `CHAR_LENGTH()` to count characters. Our titles only have plain letters, so you
won't see a difference in the data here.

<SqlPanel
snippet={{
		sql: 'SELECT title, SUBSTR(title, 1, 5) AS start, LENGTH(title) AS letters FROM books',
		postgres: 'SELECT title, LEFT(title, 5) AS start, LENGTH(title) AS letters FROM books',
		mysql: 'SELECT title, LEFT(title, 5) AS start, CHAR_LENGTH(title) AS letters FROM books',
		features: ['leftChars', 'textLength']
	}}
/>

Joining texts is the third difference: PostgreSQL and SQLite use `||`, MySQL uses `CONCAT()`.

<SqlPanel
snippet={{
		sql: "SELECT name || ' (' || country || ')' AS tag FROM authors",
		mysql: "SELECT CONCAT(name, ' (', country, ')') AS tag FROM authors",
		features: ['concat']
	}}
/>

**Dialect note:** `UPPER`, `LOWER`, `SUBSTR`, `REPLACE` and `TRIM` work in all three dialects. When
you're unsure, prefer `SUBSTR` over `LEFT`, and remember `CHAR_LENGTH` in MySQL.

**Takeaway:** a function takes a value and returns a new one, row by row, and you can nest them. SQL
counts text positions from 1.
