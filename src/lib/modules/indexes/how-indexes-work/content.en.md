<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import Race from './Race.svelte';
	import examples from './examples.ts';
	import { create } from './panels.ts';
</script>

Think of the index at the back of a thick book. To find every page about "glass", you don't read the book from the first page to the last: you look up "glass" in the alphabetical list and jump to the pages it names. A database **index** works the same way. Without one, the database has no shortcut. A table keeps its rows in no useful order, so to find the books that cost 13.50 it has to read **every row** and check it:

<StepPlayer sql={examples.scan} start="where" />

The **WHERE** step checks all 16 books, one after the other, and keeps one. This is a **full scan** (PostgreSQL calls it a _Seq Scan_, a sequential scan). With 16 rows that takes no time. With 16 million rows it reads 16 million rows to find one, and it does that again for every query.

## A sorted list with pointers: the B-tree

An index is a second structure next to the table. It holds the values of one column **in sorted order**, and next to each value a pointer to its row. Sorted is the key: in a sorted list you can jump into the middle and know at once whether to go left or right. The usual kind of index, in all three databases, is a **B-tree**. The sorted entries are split into small blocks, the **leaves**. Above them sits a **root** node that only says which leaf covers which range of values. Here is an index on `books.price` with four leaves:

<Lesson />

Pick a price and follow the lookup. The root compares it with its keys and sends the lookup to one leaf. The leaf holds the value and the row id, and only then is the table touched, for exactly the rows that match. The database reads 2 index nodes and 1 row instead of 16 rows. Switch to **price &gt;=**: the lookup jumps to the first matching entry and walks right along the leaves, which are kept in order. This is why an index helps with ranges (`&gt;`, `BETWEEN`) and with ORDER BY as well.

Now drag the slider. A full scan grows with the table: ten times the rows, ten times the work. A B-tree grows a new level only when the levels below are full, and each node holds hundreds of entries. Three levels reach millions of rows, four levels reach a billion. That is the whole trick behind fast lookups in big tables.

<TryThis>

- Pick a price that no book has (20.00). How many leaves does the lookup read before it knows the answer?
- Switch the dialect to SQLite at the top. Where does the book without a price (NULL) move to?
- With **price &gt;=**, which price makes the walk read all four leaves? Compare the counts with the full scan.

</TryThis>

## Creating an index

You create an index with **CREATE INDEX**, a name and the table and column. The name is up to you; a common habit is table, column and `_idx`. Then you query the table exactly as before:

<SqlPanel snippet={create.snippet} fresh />

The result is the same row as without the index. That is a rule worth remembering: **an index never changes what a query returns**, only how the database finds it. You don't mention the index in the query, either. The database decides by itself whether to use it. The next module shows how to see that decision.

## Does it matter? A race

On 16 books you can't measure a difference. So here is a bigger table: every time someone opens a book's page, the shop logs a visit, with the book and how many seconds the person stayed. The race below builds 200,000 visits, counts the visits that lasted exactly 123 seconds, creates an index on `seconds` and counts again:

<Race />

The lookup without an index reads all 200,000 rows. With the index it reads a few nodes and the matching entries. The exact times depend on your computer, but the difference is usually more than tenfold, and it grows with the table. Building the index takes a while too: the database has to sort all 200,000 values once. After that it keeps the index up to date with every INSERT, UPDATE and DELETE, which is the price of an index (more on that in the third module).

**Dialect note:** `CREATE INDEX name ON table (column)` is the same in PostgreSQL, SQLite and MySQL, and all three build a B-tree by default. They differ in details you rarely see: an index page holds 8 KB in PostgreSQL, 4 KB in SQLite and 16 KB in MySQL, and an ascending index keeps NULL after the largest value in PostgreSQL but before the smallest in SQLite and MySQL (the lesson above follows the dialect switch).

**Takeaway:** without an index, a WHERE reads every row of the table (a **full scan**). An **index** keeps a column's values sorted in a **B-tree**, so a lookup goes root → leaf → row in a few steps, even in a huge table, and ranges walk along the sorted leaves. `CREATE INDEX books_price_idx ON books (price)` creates one. An index changes the speed of a query, never its result, and the database decides on its own when to use it.
