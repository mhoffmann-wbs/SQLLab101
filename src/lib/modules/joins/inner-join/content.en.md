<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const ambiguous = 'SELECT id, title, name FROM books b JOIN authors a ON a.id = b.author_id';
	const fixed = 'SELECT b.id, b.title, a.name FROM books b JOIN authors a ON a.id = b.author_id ORDER BY b.id';
</script>

In the shop, a book stores only the number of its author: `books.author_id` is a foreign key that points at
`authors.id`. That keeps the data tidy, but a list of titles with author names needs both tables. A
**JOIN** puts them side by side. Read it like this: for every row of the left table, find the rows of the
right table where the **ON** condition is TRUE, and glue each pair together.

<StepPlayer sql={examples.withAuthor} start="join" />

Look at the JOIN step. Each column header carries the alias of its table, `b` for books and `a` for authors.
Each book is paired with the one author whose `id` equals its `author_id`. Then SELECT picks the two
columns you asked for. The result has 16 rows, one per book.

Two small tools make this readable:

- A **table alias**: `books b` lets you write `b` instead of `books` everywhere in the query.
- A **qualified column**: `b.title` says which table the column comes from. Use it for every column in a
  join, at least whenever two tables have a column with the same name, like `id` here.

Now look at the authors. Eight authors exist, but Rui Costa wrote no book. No book has `author_id = 8`, so
the author finds no partner and the **inner join** (plain `JOIN` means `INNER JOIN`) drops them. Rows
without a partner are struck through in the visual. The same happens on the other side: a book without any
match would disappear too.

The ON condition can be anything, not only a key match. Combine a join with WHERE to filter the pairs:

<StepPlayer sql={examples.inCategory} start="join" />

The Untitled Draft has no category (`category_id` is NULL). NULL never equals anything, so it finds no
partner and is dropped by the join before WHERE even starts.

<TryThis>

- Change the first query to also show `a.country`. Which authors write from Germany?
- Join books with categories and show `b.title` and `c.name`. How many rows come back, and which book is missing?
- Swap the tables: `FROM authors a JOIN books b ON …`. Does the result change?
- Run the ambiguous query below. Then add `b.` and `a.` in front of the columns until it works.

</TryThis>

If you forget to say which table a column belongs to, the database can't choose between the two `id`
columns:

<SqlPanel snippet={ambiguous} />

Qualified, it works:

<SqlPanel snippet={fixed} />

**Dialect note:** all three dialects join the same way, but the error for an ambiguous column is worded
differently: PostgreSQL says `column reference "id" is ambiguous`, SQLite `ambiguous column name: id`, and
MySQL `Column 'id' in field list is ambiguous`. Also, without `ORDER BY` the database may return the joined
rows in any order, and the dialects do. That's why the example above sorts by `b.id`.

**Takeaway:** `JOIN … ON` pairs the rows of two tables wherever the condition is TRUE. Give each table a
short alias and qualify your columns. An inner join keeps only rows that found a partner.
