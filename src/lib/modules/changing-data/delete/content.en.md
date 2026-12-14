<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';

	const check = String.raw`SELECT id, title FROM books WHERE published_year < 2000;
DELETE FROM books WHERE published_year < 2000;
SELECT COUNT(*) AS books_left FROM books`;
	const all = String.raw`DELETE FROM order_items;
SELECT COUNT(*) AS items_left FROM order_items;
SELECT * FROM order_items`;
	const blocked = String.raw`DELETE FROM authors WHERE id = 1`;
	const children = String.raw`DELETE FROM order_items WHERE book_id IN (SELECT id FROM books WHERE author_id = 1);
DELETE FROM books WHERE author_id = 1;
DELETE FROM authors WHERE id = 1;
SELECT id, name FROM authors`;
	const unused = String.raw`DELETE FROM authors
WHERE id NOT IN (SELECT author_id FROM books);
SELECT id, name FROM authors`;
	const nulls = String.raw`DELETE FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders) AND city <> 'Berlin';
SELECT id, name, city FROM customers WHERE id IN (8, 10)`;
	const back = {
		sql: String.raw`DELETE FROM books WHERE published_year < 2000 RETURNING id, title`,
		mysql: String.raw`DELETE FROM books WHERE published_year < 2000`,
		mysqlEquivalent: String.raw`DELETE FROM books WHERE published_year < 2000`,
		features: ['returning']
	};
</script>

Books go out of print, accounts get closed, test data has to go. **DELETE** removes whole rows. It works like UPDATE: WHERE picks the rows, and the database removes them.

```sql
DELETE FROM table WHERE condition
```

Here the shop removes every book published before the year 2000:

<StepPlayer sql={examples.old} start="delete" />

**FROM** shows the table, **WHERE** gives each row a verdict, and **DELETE** strikes through the rows with TRUE. The last step, "Table after", shows what is left: 15 rows. Only "The Long Winter Market" (1999) is affected. DELETE removes complete rows; to empty just one column of a row, use UPDATE and set it to NULL.

<TryThis>

- Click **Change the query** and replace `2000` with `2010`. Now the step-through shows an error instead of a result. Book 5 (2008) has been ordered: the section on foreign keys below explains why that stops the DELETE.
- Remove the WHERE from the query. What does the explanation say?
- Try `WHERE price < 10`. The book without a price stays. Why?

</TryThis>

## Look before you delete

The habit from UPDATE applies here, too: run a SELECT with the same WHERE first. Then count what is left.

<SqlPanel snippet={check} fresh />

The first result lists the one book that matches, the DELETE reports "1 row deleted", and the count afterwards is 15 instead of 16.

## Without WHERE, the table is empty

DELETE without WHERE removes every row. The table itself stays: its columns and rules are still there, it just has no rows.

<SqlPanel snippet={all} fresh />

All 26 rows of `order_items` are deleted. The count is 0, and `SELECT *` still shows the four column names, but no rows. (To remove the table itself you would use DROP TABLE, which is a later chapter.)

## Foreign keys protect other rows

`books.author_id` points to `authors.id`. A foreign key promises that every book has an author who exists. So the database refuses to delete an author that books still point to:

<SqlPanel snippet={blocked} fresh />

Author 1, Mara Quill, wrote books 1 and 4. The DELETE fails with an error and **nothing** is deleted. PostgreSQL names the constraint and the table that still refers to the row; SQLite says only "FOREIGN KEY constraint failed".

You have two ways out. The first is to delete the rows that point to it first, from the bottom up: the order items of her books, then the books, then the author.

<SqlPanel snippet={children} fresh />

The statements delete 5 order items, 2 books and 1 author. The last SELECT shows 7 authors; Mara Quill is gone. Think twice before you do this in real life, because the order items belong to real orders.

The second way is to delete only rows that nobody refers to. A subquery finds them:

<SqlPanel snippet={unused} fresh />

Only Rui Costa (author 8) has no books, so he is the only row that goes. `WHERE NOT EXISTS (SELECT 1 FROM books WHERE books.author_id = authors.id)` does the same.

## NULL in WHERE keeps the row

Just like in SELECT, a row is deleted only if the condition is TRUE. If it is NULL, the row stays:

<SqlPanel snippet={nulls} fresh />

Customers 8 (Oliver Smith, Manchester) and 10 (Jonas Weber) have never ordered anything. Oliver's city is not Berlin, so he is deleted. Jonas has no city: `NULL <> 'Berlin'` is NULL, not TRUE, so his row stays. If you wanted to delete him too, you would have to ask for it: `OR city IS NULL`.

**Dialect note:** a few details differ between the dialects.

- **Foreign keys in SQLite:** SQLite does not enforce foreign keys unless `PRAGMA foreign_keys = ON` is set for the connection. In this app it is switched on, so the examples behave like PostgreSQL.
- **RETURNING:** PostgreSQL and SQLite can give the deleted rows back right in the DELETE. MySQL has no RETURNING.
- **Aliases:** `DELETE FROM books b WHERE …` is a syntax error in SQLite. `DELETE FROM books AS b WHERE …` works everywhere.
- **Error messages:** every database that enforces foreign keys refuses the DELETE, but the wording differs. MySQL answers with its own error text.

<SqlPanel snippet={back} fresh />

**Takeaway:** DELETE FROM … WHERE removes the rows that WHERE picks; without WHERE it empties the table but keeps the table. Foreign keys stop you from deleting rows that others still point to: remove the children first, or delete only unreferenced rows. A NULL condition keeps the row.
