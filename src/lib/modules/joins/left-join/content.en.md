<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const countStar = 'SELECT c.name, COUNT(*) AS books FROM categories c LEFT JOIN books b ON b.category_id = c.id GROUP BY c.id, c.name ORDER BY c.id';
	const sorted = 'SELECT a.name, b.title FROM authors a LEFT JOIN books b ON b.author_id = a.id ORDER BY a.id, b.id';
</script>

An inner join silently drops rows without a partner. Often that is exactly what you don't want: "list all
authors" should include the author who has not written anything yet. **LEFT JOIN** keeps every row of the
left table, the one before the word JOIN. If a row finds no partner, the columns of the right table are
filled with NULL.

<StepPlayer sql={examples.allAuthors} start="join" />

In the JOIN step, find Rui Costa. Instead of being struck through, the row stays and the book columns are
tagged "filled with NULL". The result has 17 rows: 16 books plus Rui Costa with an empty title.

The order of the tables now matters. In `authors a LEFT JOIN books b` the authors are kept. Write
`books b LEFT JOIN authors a` and the books are kept instead (and since every book has an author, nothing
extra would show up).

## Finding what is missing

Rows with NULL on the right are exactly the ones without a partner. Filter on a column of the right table
that can never be NULL otherwise, usually its primary key, and you get the lonely rows:

<StepPlayer sql={examples.noBooks} start="where" />

This pattern is called an **anti-join**: "authors for whom no book exists". WHERE runs after the join, so
it sees the NULLs that LEFT JOIN added. Use `IS NULL`, never `= NULL` (see chapter 4).

## Counting with a LEFT JOIN

Which category has no books? Count per category, and count a column of the right table:

<StepPlayer sql={examples.perCategory} start="join" />

Poetry shows 0. `COUNT(b.id)` skips NULLs, and the only row of Poetry has NULL in `b.id`. If you wrote
`COUNT(*)` instead, that single padded row would be counted and Poetry would show 1, which is wrong. Try
it below.

<TryThis>

- Run the anti-join for categories: which category has no books? Start from `categories c LEFT JOIN books b ON b.category_id = c.id`.
- Change `COUNT(b.id)` to `COUNT(*)`. Which row changes, and why?
- Swap the tables in the first query (`books b LEFT JOIN authors a`). How many rows do you get now?
- Which customers have never placed an order? Join `customers` to `orders` with a LEFT JOIN.

</TryThis>

Here is the wrong count, so you can see Poetry with 1:

<SqlPanel snippet={countStar} />

**Dialect note:** LEFT JOIN, the anti-join and COUNT behave the same in PostgreSQL, SQLite and MySQL. What
differs is the order of the rows when you don't sort: PostgreSQL tends to return the authors' books in the
order of the `books` table, SQLite groups them by author. If the order matters, sort it yourself:

<SqlPanel snippet={sorted} />

**Takeaway:** `LEFT JOIN` keeps every row of the left table and fills the right side with NULL where
nothing matches. Add `WHERE right.id IS NULL` to find the rows without a partner, and count with
`COUNT(right.id)`, not `COUNT(*)`.
