<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const create = {
		sql: String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books (id),
  rating INTEGER
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4);
SELECT r.id, b.title, r.rating
FROM reviews r JOIN books b ON b.id = r.book_id
ORDER BY r.id`,
		mysql: String.raw`CREATE TABLE reviews (
  id INT PRIMARY KEY,
  book_id INT NOT NULL,
  rating INT,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4);
SELECT r.id, b.title, r.rating
FROM reviews r JOIN books b ON b.id = r.book_id
ORDER BY r.id`,
		features: ['inlineReferences']
	};
	const missing = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 99, 5)`;
	const refuse = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 2, 4);
DELETE FROM books WHERE id = 16`;
	const tidy = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 2, 4);
DELETE FROM reviews WHERE book_id = 16;
DELETE FROM books WHERE id = 16;
SELECT COUNT(*) AS books_left FROM books`;
	const setnull = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE SET NULL
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4);
DELETE FROM books WHERE id = 16;
SELECT * FROM reviews ORDER BY id`;
	const nullfk = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, NULL, 5);
SELECT * FROM reviews`;
</script>

In the bookshop, `books.author_id` points to `authors.id`. That is a **foreign key**: a column whose values have to exist in another table. You joined on it, and in the chapter on changing data you saw the database refuse a DELETE because of it. That rule was declared when the table was created, and now you declare one yourself.

Say the shop wants customer reviews. Each review belongs to one book, so `reviews` gets a column `book_id`:

```sql
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
    ON DELETE CASCADE
);
```

`FOREIGN KEY (book_id) REFERENCES books (id)` says: every `book_id` must be an `id` in `books`. The last part, `ON DELETE CASCADE`, decides what happens when a book is deleted. Here three reviews exist: two for book 16, "The Weather Book", which was never ordered, and one for book 2. Delete book 16:

<StepPlayer sql={examples.cascade} {setup} start="cascade" />

**FROM** and **WHERE** pick book 16, and **DELETE** strikes it through. The step **ON DELETE** shows the other table: the two reviews of book 16 are struck through and tagged "deleted by ON DELETE CASCADE". Review 3 belongs to another book and stays. The "Table after" step shows `books` with 15 rows.

<TryThis>

- Click **Change the query** and replace `16` with `2`. Now you get an error: book 2 has been ordered, and `order_items` has a foreign key to `books` without a CASCADE. A cascade only applies to the foreign key that says so.
- Go back to `16` and step through to **ON DELETE**. Which review is not struck through, and why?

</TryThis>

## A value must exist

Create the table without the cascade and put reviews in it. A join shows that every review has a book:

<SqlPanel snippet={create} fresh />

The foreign key is checked on every change. A review for a book that does not exist is refused:

<SqlPanel snippet={missing} fresh />

PostgreSQL names the constraint it violated, `reviews_book_id_fkey`; SQLite says only "FOREIGN KEY constraint failed". Nothing is inserted. The same check runs on UPDATE: setting `book_id` to a missing book fails.

The rule only applies to values. A foreign key column that allows NULL may be left empty: NULL means "no book", and that is not a reference to a missing row.

<SqlPanel snippet={nullfk} fresh />

## What happens on DELETE

Now the other direction: someone deletes a row that others point to. You choose the behaviour with `ON DELETE`:

| Rule                 | What happens to the reviews of a deleted book   |
| -------------------- | ----------------------------------------------- |
| (none)               | The DELETE is refused. This is the default.     |
| `ON DELETE CASCADE`  | The reviews are deleted, too.                   |
| `ON DELETE SET NULL` | The reviews stay, their `book_id` becomes NULL. |

Without a rule, the database protects the reviews. This is what you saw in the DELETE module of the chapter on changing data:

<SqlPanel snippet={refuse} fresh />

Book 16 still has two reviews, so the DELETE fails and no row changes. To remove the book, you would first delete its reviews:

<SqlPanel snippet={tidy} fresh />

`CASCADE` does this step for you, as in the step-through above. Use it for rows that make no sense without their parent: reviews of a deleted book, the items of a deleted order.

`SET NULL` keeps the row but cuts the link. The column must allow NULL, so there is no `NOT NULL` this time:

<SqlPanel snippet={setnull} fresh />

Reviews 1 and 2 are still there, but their `book_id` is now NULL. Use this when the row is worth keeping on its own, such as reviews that should still count towards statistics.

A foreign key is also the column you join on: `reviews.book_id = books.id`. The database now guarantees that every `book_id` in the join finds its book: no review points to a book that does not exist.

**Dialect note:** foreign keys work a little differently across the dialects.

- **Where to write it:** `book_id INTEGER REFERENCES books (id)` next to the column works in PostgreSQL and SQLite. MySQL 8 accepts that line but ignores it, so no check happens. A separate `FOREIGN KEY (book_id) REFERENCES books (id)` line works everywhere; the examples above use it.
- **SQLite checks only on request:** SQLite enforces foreign keys only after `PRAGMA foreign_keys = ON`, for every new connection. This app switches it on, so you see the same behaviour as in PostgreSQL.
- **Error messages:** the databases refuse the same statements, but their wording differs, as you saw above.

**Takeaway:** `FOREIGN KEY (col) REFERENCES table (col)` makes the database check that every value exists in the other table; NULL is allowed unless the column is NOT NULL. When a referenced row is deleted, the default is to refuse. `ON DELETE CASCADE` deletes the dependent rows, `ON DELETE SET NULL` keeps them and empties the reference.
