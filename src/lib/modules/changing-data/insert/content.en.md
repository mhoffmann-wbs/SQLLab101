<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';
	const partial = String.raw`INSERT INTO customers (id, name, country, joined_on)
VALUES (11, 'Ella Moss', 'UK', '2025-01-10');
SELECT * FROM customers WHERE id = 11`;
	const noName = 'INSERT INTO categories (id) VALUES (6)';
	const dupId = "INSERT INTO categories (id, name) VALUES (5, 'Travel')";
	const noId = {
		sql: "INSERT INTO categories (name) VALUES ('Travel'); SELECT * FROM categories",
		features: ['autoId']
	};
	const copy = {
		sql: String.raw`INSERT INTO books (id, title, author_id, category_id, published_year, price, stock)
SELECT id + 16, title || ' (2nd ed.)', author_id, category_id, 2026, price, 0
FROM books
WHERE published_year < 2010;
SELECT id, title, price, stock FROM books WHERE id > 16`,
		mysql: String.raw`INSERT INTO books (id, title, author_id, category_id, published_year, price, stock)
SELECT id + 16, CONCAT(title, ' (2nd ed.)'), author_id, category_id, 2026, price, 0
FROM books
WHERE published_year < 2010;
SELECT id, title, price, stock FROM books WHERE id > 16`,
		features: ['concat']
	};
	const fit = {
		sql: String.raw`INSERT INTO books (id, title, author_id, category_id, published_year, price, stock)
VALUES (17, 'Tide Tables', 1, 1, 2026, 12.345, 5);
SELECT id, price FROM books WHERE id = 17`,
		features: ['typeCheck']
	};
</script>

So far you only read data. **INSERT** is the first statement that changes it: it adds new rows to a table.
You name the table, the columns you want to fill, and one list of values per new row.

<StepPlayer sql={examples.shelves} start="insert" />

The first step, **values**, shows the two new rows exactly as you typed them. The next step puts them at the
end of `categories`, marked as new rows, and the last one shows the table afterwards: seven shelves instead
of five. The values are matched to the columns **by position**: the first value goes into the first column of
the list, the second into the second. That is why you always write the column list: `(id, name)`.

Several rows go into one statement as several lists after VALUES, separated by commas. The database
reports how many rows it added: here, 2.

<TryThis>

- Click **Change the query** and add a third row, `(8, 'Music')`. How many rows does the table have now?
- Swap the two values of the first row: `('Travel', 6)`. What goes wrong, and why?
- Leave out the column list: `INSERT INTO categories VALUES (6, 'Travel')`. It works, but what happens when somebody adds a column to the table later?

</TryThis>

## Columns you leave out

You don't have to fill every column. A column that is not in your list gets its **default**, and without a
declared default that is NULL. A new customer without email and city is perfectly fine, because the table
allows NULL there:

<SqlPanel snippet={partial} fresh />

The result shows the new customer with `email` and `city` empty (NULL). Every run of this panel starts from the
original data, so you can run it as often as you like: the lessons database is never changed.

## When the database says no

The table's rules (chapter 12 shows how to declare them) are checked for every new row. If a row breaks one,
the **whole statement** fails and nothing is added. Try these two:

<SqlPanel snippet={noName} fresh />

`categories.name` is declared NOT NULL, and the statement left it out. So the database rejects the row.

<SqlPanel snippet={dupId} fresh />

A category with `id` 5 (Poetry) already exists, and a primary key must be unique. The same happens for a
UNIQUE column such as `categories.name`: try `(6, 'Poetry')`. Fixing the problem means a different value,
or, if you want to update the existing row instead, an upsert (a later module).

What about the `id` itself? Leave it out and see what your dialect does:

<SqlPanel snippet={noId} fresh />

## New ids back: RETURNING

When the table numbers new rows itself, you don't know their ids before the insert. Yet you often need them
right away, for example to add the items of an order you just created. Here a small `wishlist` table
(`id`, `customer_id`, `book_id`) numbers its ids automatically and already holds two wishes, ids 1 and 2.
Customer 3 adds two books, and **RETURNING** asks for the new rows back:

<StepPlayer sql={examples.newIds} {setup} start="returning" />

After **values** and **insert**, the **returning** step hands back a small result: one row per new row, with
the columns you listed after RETURNING. The database chose the ids 3 and 4, and you have them without a second
query. RETURNING works like the column list of a SELECT over the new rows, so `RETURNING *` gives every column.

<TryThis>

- Click **Change the query** and replace `RETURNING id, book_id` with `RETURNING *`.
- Add `id` to the column list and write `DEFAULT` as its value: `(id, customer_id, book_id) VALUES (DEFAULT, 3, 7)`. DEFAULT means "what this column gets when you leave it out". Does your dialect accept it?
- Now write an id of your own instead: `VALUES (10, 3, 7)`. What does PostgreSQL say, and what do SQLite and MySQL do?

</TryThis>

## Insert the result of a query

Instead of VALUES you can write a **SELECT**. Every row the query returns becomes a new row. The columns of the
SELECT are matched to the column list by position again. Here the two books published before 2010 get a second
edition: new ids, a new title, the year 2026 and no stock yet.

<SqlPanel snippet={copy} fresh />

Two rows were added (ids 21 and 25, because the books they were copied from had ids 5 and 9). **Habit:** run the
SELECT part on its own first, and look at what it returns. Only when those rows are what you want, put
`INSERT INTO … ` in front of it. That is far easier than undoing a wrong insert.

<TryThis>

- Run only the SELECT part of the panel above (from `SELECT id + 16` to the `WHERE` line). Do you see the two rows that would be inserted?
- Change the filter to `published_year &lt; 2000`. How many rows does the insert add now?
- Remove the `WHERE` line. How many rows would be added? Why is it good that you can look at that first?

</TryThis>

**Dialect note:** In SQLite, the INTEGER primary key `id` of these tables numbers a new row for you when you
leave `id` out: the new category gets 6. PostgreSQL and MySQL reject the missing id here, because these tables
don't declare an auto-numbered id (chapter 12 shows how). The same split shows in values that don't fit the
column. PostgreSQL and MySQL round `12.345` to `12.35` in the `price` column and reject `'many'` for an integer
column such as `stock`, while SQLite stores both exactly as given. Run this and compare the price:

<SqlPanel snippet={fit} fresh />

The `wishlist` table shows the other differences. MySQL has no RETURNING: after the insert,
`SELECT LAST_INSERT_ID()` gives the id of the first new row (the others follow it). SQLite has no DEFAULT inside
VALUES; leave the column out instead. PostgreSQL's `GENERATED ALWAYS` refuses an id you write yourself, while
SQLite and MySQL store it and carry on numbering after it. `INSERT INTO wishlist DEFAULT VALUES` adds a row made
of defaults only (PostgreSQL and SQLite; here it fails, because `customer_id` must not be NULL).

**Takeaway:** `INSERT INTO table (columns) VALUES (…), (…)` adds rows, matched to the columns by position.
Columns you leave out become NULL (or their default), and a row that breaks a rule makes the whole statement fail.
`INSERT … SELECT` adds the rows of a query, and you should look at that SELECT on its own first. `RETURNING`
hands back the new rows, ids included (not in MySQL).
