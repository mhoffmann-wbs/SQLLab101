<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';

	const add = String.raw`ALTER TABLE books ADD COLUMN pages INTEGER;
UPDATE books SET pages = 320 WHERE id = 1;
SELECT id, title, pages FROM books WHERE id <= 3 ORDER BY id`;
	const notNull = String.raw`ALTER TABLE books ADD COLUMN isbn TEXT NOT NULL`;
	const notNullDefault = String.raw`ALTER TABLE books ADD COLUMN isbn TEXT NOT NULL DEFAULT 'unknown';
SELECT id, title, isbn FROM books WHERE id <= 3 ORDER BY id`;
	const rename = String.raw`ALTER TABLE authors RENAME COLUMN born_year TO birth_year;
SELECT id, name, birth_year FROM authors WHERE id <= 3 ORDER BY id`;
	const oldName = String.raw`ALTER TABLE authors RENAME COLUMN born_year TO birth_year;
SELECT born_year FROM authors`;
	const drop = String.raw`ALTER TABLE employees DROP COLUMN salary;
SELECT * FROM employees WHERE id = 1`;
	const renameTable = String.raw`ALTER TABLE authors RENAME TO writers;
SELECT b.title, w.name
FROM books b JOIN writers w ON w.id = b.author_id
WHERE b.id <= 3
ORDER BY b.id`;
	const changeType = {
		sql: String.raw`ALTER TABLE books ALTER COLUMN stock TYPE BIGINT`,
		mysql: String.raw`ALTER TABLE books MODIFY stock BIGINT NOT NULL`,
		features: ['alterColumn']
	};
	const dropUnique = String.raw`ALTER TABLE customers DROP COLUMN email`;
</script>

A table is rarely finished. The shop wants to store the number of pages, a column got a poor name, an old column is no longer needed. You do not have to drop the table and lose its rows: **ALTER TABLE** changes it in place.

```sql
ALTER TABLE table ADD COLUMN column type
```

Here the shop adds a column `format` to `books`, with the default `'paperback'`:

<StepPlayer sql={examples.format} start="alter" />

The step **ALTER TABLE** shows `books` with the new column at the far right, marked "set". The table has 16 rows, and all of them got the value `paperback`: an existing row gets the **DEFAULT**. Without a DEFAULT, every existing row would get NULL, because the database cannot guess a value.

<TryThis>

- Click **Change the query** and remove `DEFAULT 'paperback'`. How does the new column look now?
- Replace the statement with `ALTER TABLE books DROP COLUMN stock`. What does the step show?
- Try `ALTER TABLE authors RENAME COLUMN born_year TO birth_year`. What changes in the table, and what stays the same?

</TryThis>

## Add a column, then fill it

A new column without a DEFAULT is NULL in every row. You fill it with UPDATE, as in the chapter on changing data:

<SqlPanel snippet={add} fresh />

Book 1 has 320 pages now, books 2 and 3 are still NULL.

A new column can be declared `NOT NULL`, but there is a catch. The existing rows would have to get a value, and without a DEFAULT there is none:

<SqlPanel snippet={notNull} fresh />

The statement fails. PostgreSQL says that the column "contains null values"; SQLite refuses to add a NOT NULL column with a default of NULL. Give the column a DEFAULT and it works, because the existing rows get that value:

<SqlPanel snippet={notNullDefault} fresh />

## Rename and drop

`RENAME COLUMN … TO …` changes only the name. The data stays, but every query that uses the old name breaks:

<SqlPanel snippet={rename} fresh />

<SqlPanel snippet={oldName} fresh />

The second panel fails: the old name does not exist any more (PostgreSQL: `column "born_year" does not exist`, SQLite: `no such column: born_year`). After renaming something, check the queries that use it.

`DROP COLUMN` removes a column **with all its values**. There is no undo:

<SqlPanel snippet={drop} fresh />

The `salary` column is gone; five columns are left. The step-through shows the dropped column struck through in the same way.

`RENAME TO` gives the table a new name. The foreign key from `books` follows the table to its new name, so a join works as before, as long as the query uses the new name:

<SqlPanel snippet={renameTable} fresh />

The join through `writers` returns the same authors as before.

## What your dialect cannot change

PostgreSQL can change a column's type. SQLite cannot: its ALTER TABLE can only add, rename and drop columns.

<SqlPanel snippet={changeType} fresh />

In PostgreSQL this succeeds. In SQLite it is a syntax error. Adding a rule to an existing table is limited in the same way: PostgreSQL and MySQL add any constraint with `ALTER TABLE … ADD CONSTRAINT name …`, while SQLite adds only a CHECK, such as `ALTER TABLE books ADD CHECK (stock >= 0)`. For anything else in SQLite you create a new table with the structure you want, copy the rows with `INSERT INTO … SELECT`, and drop the old table.

SQLite also cannot drop a column that carries a rule such as UNIQUE or PRIMARY KEY:

<SqlPanel snippet={dropUnique} fresh />

PostgreSQL drops `customers.email` without complaint. SQLite answers `cannot drop UNIQUE column: "email"`.

**Dialect note:** ALTER TABLE is where the dialects differ most.

- **Change a type:** PostgreSQL `ALTER COLUMN … TYPE`, MySQL `MODIFY column type` (you repeat the whole column definition), SQLite: not possible.
- **Limits of SQLite:** it cannot add a UNIQUE or PRIMARY KEY column, and it cannot drop a column that has such a rule.
- **Adding NOT NULL:** a NOT NULL column needs a DEFAULT on a table that has rows. The error message differs between PostgreSQL and SQLite.

**Takeaway:** ALTER TABLE changes a table without losing its rows. ADD COLUMN fills existing rows with NULL or the DEFAULT, so a NOT NULL column needs a DEFAULT. RENAME COLUMN and RENAME TO change names only, but queries with the old name break. DROP COLUMN deletes the data for good. SQLite cannot change a column's type, and of the constraints it can add only a CHECK.
