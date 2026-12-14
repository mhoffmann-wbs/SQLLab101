<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';

	const fill = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER,
  rating INTEGER,
  body VARCHAR(200),
  posted_on DATE
);
INSERT INTO reviews (id, book_id, rating, body, posted_on)
VALUES (1, 1, 5, 'Loved it', '2025-03-01');
INSERT INTO reviews (id, book_id) VALUES (2, 2);
SELECT * FROM reviews`;
	const exists = 'CREATE TABLE books (id INTEGER PRIMARY KEY)';
	const ifNot = String.raw`CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY);
SELECT COUNT(*) AS books FROM books`;
	const types = String.raw`CREATE TABLE offers (
  id INTEGER PRIMARY KEY,
  label TEXT,
  price NUMERIC(6, 2),
  active BOOLEAN
);
INSERT INTO offers (id, label, price, active) VALUES (1, 'Sale', 12.345, TRUE);
SELECT * FROM offers`;
	const noKey = String.raw`CREATE TABLE notes (id INTEGER, label TEXT);
INSERT INTO notes (id, label) VALUES (1, 'a');
INSERT INTO notes (id, label) VALUES (1, 'b');
SELECT * FROM notes`;
	const drop = String.raw`CREATE TABLE scratch (id INTEGER PRIMARY KEY);
DROP TABLE scratch;
SELECT * FROM scratch`;
	const dropIf = String.raw`DROP TABLE IF EXISTS scratch;
SELECT 'no error' AS result`;
	const widget = {
		sql: 'CREATE TABLE gadgets (id INTEGER PRIMARY KEY, kind WIDGET)',
		features: ['typeNames']
	};
	const tooLong = {
		sql: String.raw`CREATE TABLE tags (id INTEGER PRIMARY KEY, label VARCHAR(3));
INSERT INTO tags (id, label) VALUES (1, 'abcd');
SELECT * FROM tags`,
		features: ['varcharLength']
	};
</script>

Until now you worked with tables that were already there. **CREATE TABLE** makes a new one. You give it a name,
and for every column a name and a **type**: what kind of value the column holds. The bookshop wants to collect
reviews, so let's build a `reviews` table.

<StepPlayer sql={examples.reviews} start="create" />

The step **CREATE TABLE** shows the new table: five columns and no rows. Under every column name you see the
type exactly as you wrote it, and the `PRIMARY KEY` badge on `id`. The last step, **Table after**, shows the same empty
table as part of the database. Creating a table adds no rows; it only defines the shape every row will have.

The column list sits in parentheses, one column per comma: `name type [rules]`. The types you will use most:

- **INTEGER**: whole numbers (ids, counts, a rating of 1 to 5).
- **TEXT**: text of any length. **VARCHAR(200)**: text of at most 200 characters.
- **NUMERIC(6, 2)**: exact decimals with at most 6 digits in total, 2 of them after the point. Use it for money.
- **DATE**: a calendar day such as `'2025-03-01'`.
- **BOOLEAN**: true or false.

**PRIMARY KEY** marks the column that identifies a row, here `id`. No two rows can share its value.

<TryThis>

- Click **Change the query** and add a column `helpful INTEGER`. Where does it show up in the new table?
- Change `VARCHAR(200)` to `TEXT`. What changes under the column name?
- Remove `PRIMARY KEY`. What disappears?

</TryThis>

## Fill it and read it

A new table is empty, so you fill it with INSERT as before. Columns you leave out become NULL. The panel creates the
table, adds two reviews and reads them back:

<SqlPanel snippet={fill} fresh />

You get one result per statement. The last one shows review 1 complete and review 2 with NULL for everything you
didn't give. (We pass the `id` ourselves; the INSERT module showed what happens when you leave it out.)

## The types in action

Here a table with a decimal and a boolean column. The price `12.345` has three decimals but the column allows two:

<SqlPanel snippet={types} fresh />

PostgreSQL rounds it to `12.35` and shows the boolean as `true`. SQLite stores `12.345` as given and shows the boolean as `1`. A value with too many digits before the point,
such as `12345.67` in `NUMERIC(6, 2)`, is refused there with `numeric field overflow`.

## A name can only be used once

Creating a table whose name is taken is an error and changes nothing:

<SqlPanel snippet={exists} fresh />

If a script should work whether or not the table exists yet, write **IF NOT EXISTS**. The statement then does
nothing when the table is already there, and the old table keeps its rows:

<SqlPanel snippet={ifNot} fresh />

## Why a primary key

Without a primary key nothing stops you from adding the same id twice. The table accepts both rows. With `id INTEGER PRIMARY KEY` the second INSERT would fail.

<SqlPanel snippet={noKey} fresh />

## Removing a table: DROP TABLE

**DROP TABLE** deletes a table with its rows, its columns and its rules. It is not the same as DELETE, which removes only the rows and leaves the empty table. Afterwards the table is gone for good:

<SqlPanel snippet={drop} fresh />

The last SELECT fails because `scratch` no longer exists. Dropping a table that isn't there is an error too, unless you write **IF EXISTS**:

<SqlPanel snippet={dropIf} fresh />

<TryThis>

- In the DROP panel, remove the `DROP TABLE scratch;` line. What does the SELECT return now?
- Replace the whole DROP panel with `DROP TABLE books`. What stops you? (Hint: which tables point to `books`?)
- In the panel that fills `reviews`, add a third INSERT that uses `id` 1 again. What happens, and why?

</TryThis>

**Dialect note:** The basics are the same in all three dialects. The types differ in how seriously they are
taken. PostgreSQL and MySQL know a fixed list of types and reject a made-up one. SQLite accepts any name and only uses it as a
hint:

<SqlPanel snippet={widget} fresh />

SQLite creates the table with the type `WIDGET`; PostgreSQL answers `type "widget" does not exist`. In the same
way, PostgreSQL and MySQL refuse text longer than `VARCHAR(3)` allows, while SQLite ignores the length:

<SqlPanel snippet={tooLong} fresh />

Which columns a table should have, and how to split data over several tables, is the topic of chapter 13.

**Takeaway:** `CREATE TABLE name (column type, …)` defines a new, empty table; a PRIMARY KEY column identifies each
row. `IF NOT EXISTS` and `IF EXISTS` make a script safe to run twice. `DROP TABLE` removes a table completely, rows
and all. SQLite treats types as hints; PostgreSQL and MySQL enforce them.
