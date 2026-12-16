<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const plain = String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20)`;
	const update = {
		sql: String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20)
ON CONFLICT (id) DO UPDATE SET stock = excluded.stock;
SELECT id, title, category_id, price, stock FROM books WHERE id IN (3, 17)`,
		mysql: String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20) AS new
ON DUPLICATE KEY UPDATE stock = new.stock;
SELECT id, title, category_id, price, stock FROM books WHERE id IN (3, 17)`,
		features: ['upsert']
	};
	const nothing = {
		sql: String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20)
ON CONFLICT (id) DO NOTHING;
SELECT id, title, stock FROM books WHERE id IN (3, 17)`,
		mysql: String.raw`INSERT IGNORE INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20);
SELECT id, title, stock FROM books WHERE id IN (3, 17)`,
		features: ['upsert']
	};
	const unique = String.raw`INSERT INTO categories (id, name)
VALUES (6, 'Poetry')
ON CONFLICT (id) DO UPDATE SET name = excluded.name`;
</script>

Imagine a list of stock counts arrives from the warehouse. Some of the books are new, some already exist in
`books`. With a plain **INSERT** you would have to check every row first: does this `id` exist? Then
UPDATE, otherwise INSERT. An **upsert** ("update or insert") does that in one statement.

First, what goes wrong without it. Two books arrive: a new one (`id` 17) and "A Map of Tea", which already
exists as `id` 3:

<SqlPanel snippet={plain} fresh />

The key 3 is already taken, so the database rejects the statement. The new book is **not** added either:
a statement is all or nothing, even though the new book came first in the list.

## Update the row that is in the way

With **ON CONFLICT (id)** you say which key can collide, and with **DO UPDATE SET** what to do with the old
row instead. In the SET part, `excluded` is the row you tried to insert, so `excluded.stock` is the 20 from the
VALUES list:

<StepPlayer sql={examples.update} start="conflict" />

Step through it: VALUES builds the two new rows, then ON CONFLICT checks each row's `id`. 17 is free, so
that row gets inserted; 3 is taken, so the existing book 3 gets updated. The INSERT step shows both changes in
the table. Now run it yourself (the SELECT after it shows both books):

<SqlPanel snippet={update} fresh />

Two rows changed: book 17 was inserted as a new row (`category_id` and `price` are NULL, because you left them
out), and book 3 was **updated**. Its stock is now 20, while its title, price and category stay as they were,
because only `stock` is in the SET list.

## Or keep the old row

Sometimes the right answer to a collision is: leave the existing row alone. That is **DO NOTHING**:

<StepPlayer sql={examples.nothing} start="conflict" />

This time the ON CONFLICT step marks the row for book 3 as skipped. Run it yourself:

<SqlPanel snippet={nothing} fresh />

Now only the new book is added (1 row changed), and "A Map of Tea" keeps its stock of 0. Without a
column in the parentheses (`ON CONFLICT DO NOTHING`), it skips a row for any collision. In MySQL the
spelling is `INSERT IGNORE`, which also skips rows for other kinds of errors, so be careful with it.

<TryThis>

- In the update panel, change the SET part to `stock = books.stock + excluded.stock` (in MySQL: `stock = books.stock + new.stock`). Book 3 had a stock of 0: what does that give, and what is the difference from the first version?
- Add `title = excluded.title` to the SET list, separated by a comma, and change the title of book 3 in the VALUES list. Which columns change now?
- Run this and read the error. Why does the conflict on `name` not get handled, although there is an upsert?

</TryThis>

<SqlPanel snippet={unique} fresh />

`ON CONFLICT (id)` handles collisions on `id` only. The new row `(6, 'Poetry')` has a free id, but the
UNIQUE column `name` collides with the existing 'Poetry', and that conflict is not covered. The upsert names
exactly one key.

**Dialect note:** PostgreSQL and SQLite share the `ON CONFLICT` syntax, and both call the row you tried to
insert `excluded`. MySQL has no ON CONFLICT: you write `ON DUPLICATE KEY UPDATE` at the end instead. It
reacts to a collision on **any** primary key or unique column, without naming one. Since MySQL 8.0.19 you can
give the new row a name (`VALUES (…) AS new`) and read it as `new.stock`. The panels above show the MySQL
text in MySQL mode but run the PostgreSQL version, because MySQL itself can't run in the browser.
The step-throughs do follow MySQL's rules. Switch to MySQL and look at the INSERT step: MySQL reports 3
affected rows for the upsert, 1 for the new book and 2 for the updated one.

**Takeaway:** a plain INSERT fails when the key already exists. `ON CONFLICT (id) DO UPDATE SET … =
excluded.…` changes the existing row instead (MySQL: `ON DUPLICATE KEY UPDATE`), and `DO NOTHING` leaves it
alone. Only the columns in the SET list change.
