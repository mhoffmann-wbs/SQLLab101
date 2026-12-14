<script>
	import Lesson from './Lesson.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const authors = String.raw`SELECT a.name, COUNT(b.id) AS books
FROM authors a
LEFT JOIN books b ON b.author_id = a.id
GROUP BY a.id, a.name
ORDER BY a.id`;
	const textCol = String.raw`CREATE TABLE tagged_books (
  id INTEGER PRIMARY KEY,
  title VARCHAR(60) NOT NULL,
  tags VARCHAR(100)
);
INSERT INTO tagged_books (id, title, tags) VALUES
  (1, 'The Silent Shore', 'cosy, classic'),
  (3, 'A Map of Tea', 'cosy, travel'),
  (5, 'The Salt Road', 'classic, travel');
SELECT title FROM tagged_books WHERE tags = 'cosy';
SELECT title FROM tagged_books
WHERE tags LIKE '%cosy%' ORDER BY id`;
	const dupTag = `${setup};
INSERT INTO book_tags (book_id, tag_id) VALUES (1, 1)`;
	const badTag = `${setup};
INSERT INTO book_tags (book_id, tag_id) VALUES (1, 9)`;
	const details = String.raw`CREATE TABLE book_details (
  book_id INTEGER PRIMARY KEY,
  isbn VARCHAR(20) NOT NULL UNIQUE,
  pages INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO book_details (book_id, isbn, pages)
VALUES (1, '978-0-00-000001-0', 320),
       (2, '978-0-00-000002-7', 240);
SELECT b.title, d.pages
FROM books b JOIN book_details d ON d.book_id = b.id
ORDER BY b.id`;
	const detailsTwice = `${details};
INSERT INTO book_details (book_id, isbn, pages)
VALUES (1, '978-0-00-000009-6', 200)`;
</script>

Before you create tables, you decide **how they relate**. Every link between two tables is one of three kinds, and each kind has a standard way to build it. You already use two of them in the bookshop.

<Lesson />

Click `books`: it has two foreign keys, `author_id` and `category_id`. Click `order_items`: the diagram says it links `orders` and `books`. That is the second kind, below.

## One-to-many: the key sits on the many side

One author writes many books, but each book has exactly one author. The foreign key goes into the table of the **many**: `books.author_id` points to `authors.id`. The table of the "one" needs no column for it, because the join finds the books from the other side:

<SqlPanel snippet={authors} />

Each author appears once, with the number of rows in `books` that point to it. Rui Costa has none, which is fine: nothing forces an author to have a book. The same rule gives you customers → orders and orders → order_items.

If you put the key on the wrong side, you get a column with several values in one cell, and that is not what a column is for. So ask "which side has many?" and put the foreign key there.

## Many-to-many: a table in between

A book can have several tags ("cosy", "classic"), and a tag belongs to many books. Neither table can hold a single foreign key for this. Try the obvious way out, a text column that holds the tags:

<SqlPanel snippet={textCol} fresh />

The first SELECT finds nothing: the value is `'cosy, classic'`, not `'cosy'`. `LIKE '%cosy%'` finds the books, but now you guess inside strings. It would also match a tag called `'cosy-ish'`, you cannot list all tags, and renaming "cosy" means editing text in many rows. A single `tag` column does not work either: it holds one tag per book, and a second tag needs a second column, then a third.

The fix is a third table. It holds **one row per pair** of book and tag, with a foreign key to each side. It is called a **junction table** (also link table or bridge table). You know one already: `order_items` links `orders` and `books`. For tags it looks like this:

```sql
CREATE TABLE tags (
  id INTEGER PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE
);
CREATE TABLE book_tags (
  book_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (book_id, tag_id),
  FOREIGN KEY (book_id) REFERENCES books (id),
  FOREIGN KEY (tag_id) REFERENCES tags (id)
)
```

Both tables exist now and hold three tags and seven links (the step-through creates them out of sight). To read a book with its tags, you join through the junction table: books → `book_tags` → `tags`.

<StepPlayer sql={examples.tagged} {setup} start="join" />

Step through the two **JOIN** steps. The first attaches `book_tags` to `books`: only four of the 16 books have a tag, so the others drop out, and a book with two tags is matched twice. The second JOIN looks up the tag name for each link. The result has seven rows: "The Silent Shore", "A Map of Tea" and "The Salt Road" have two tags each, "Night Kitchen Notes" has one.

<TryThis>

- Click **Change the query** and add `WHERE t.name = 'cosy'`. Which books are left?
- Make both `JOIN`s a `LEFT JOIN`. How many rows do you get now, and what do the books without a tag show?
- Replace `b.title` by `COUNT(*) AS books` and add `GROUP BY t.name`. How many books has each tag?

</TryThis>

## The junction table guards itself

Its primary key is the **pair** `(book_id, tag_id)`, so the same tag cannot be put on the same book twice:

<SqlPanel snippet={dupTag} fresh />

The two foreign keys check that both sides exist: tag 9 does not.

<SqlPanel snippet={badTag} fresh />

A junction table may carry its own facts about the link, such as `quantity` and `unit_price` in `order_items`: they belong to the pair, not to one side.

## One-to-one: rare, but useful

Sometimes each row has at most one partner: one book, one row of technical details. You build it like a one-to-many, but the foreign key is **also the primary key** (or UNIQUE), so a second row cannot point to the same book:

<SqlPanel snippet={details} fresh />

The details of book 1 and book 2 are joined to their titles. A second detail row for book 1 is refused:

<SqlPanel snippet={detailsTwice} fresh />

Most of the time you can simply put the columns into the main table. A separate table makes sense when the data is optional (most rows would be NULL), rarely needed, or has other access rules.

**Dialect note:** modelling is the same in every dialect: one-to-many, many-to-many and one-to-one are built from primary keys, foreign keys and UNIQUE, as in the chapter on creating tables. Only the wording of the errors differs, for example `duplicate key value violates unique constraint "book_tags_pkey"` in PostgreSQL and `UNIQUE constraint failed: book_tags.book_id, book_tags.tag_id` in SQLite.

**Takeaway:** a relationship is one of three kinds. One-to-many: the foreign key sits on the many side. Many-to-many: a junction table with two foreign keys, and a primary key over both. One-to-one: a foreign key that is also UNIQUE or the primary key. Never squeeze several values into one cell.
