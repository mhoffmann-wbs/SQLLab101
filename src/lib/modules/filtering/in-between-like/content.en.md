<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Some conditions are so common that SQL has a short form for them: a list of values (**IN**), a range
(**BETWEEN**) and a text pattern (**LIKE**).

## IN: one of several values

You could write several ORs. `IN` says the same thing in one go:

<StepPlayer sql={examples.inList} start="where" />

This returns the same eight books as `WHERE category_id = 1 OR category_id = 3`:

<SqlPanel snippet={examples.orList} />

The book without a category (`Untitled Draft`) is not in the result: NULL is not in any list. Put
`NOT` in front to get the opposite: `NOT IN`. Careful, though: rows with NULL are dropped there too.

<StepPlayer sql={examples.notIn} start="where" />

Lucas Martin and Jonas Weber have no city, so the database cannot say that their city is not Berlin or London.
Both are missing from the result.

## BETWEEN: a range, ends included

`x BETWEEN a AND b` means `x >= a AND x <= b`. **Both ends count**:

<StepPlayer sql={examples.between} start="where" />

The books from 2015 and 2020 are in the result. The `AND` here belongs to BETWEEN, it is not a second
condition. BETWEEN works for numbers, text and dates. Dates are written as text in the form `'YYYY-MM-DD'`:

<StepPlayer sql={examples.dates} start="where" />

## LIKE: match a pattern

`LIKE` compares text with a pattern. Two characters are special: `%` stands for any number of characters
(also none), `_` stands for exactly one character.

<StepPlayer sql={examples.like} start="where" />

`'The%'` means "starts with The". `'%glass%'` means "contains glass" anywhere. With `_`, you fix the
position: `'_a%'` means "second letter is a, the rest is free".

<StepPlayer sql={examples.underscore} start="where" />

`NOT LIKE` gives you the rest:

<SqlPanel snippet={examples.notLike} />

<TryThis>

- Change the IN list to `(1, 2, 3, 4)`. Which book is still missing, and why?
- Find the books published from 2022 on with `BETWEEN 2022 AND 2025`. How many are there?
- Search `LIKE '%Glass%'` and then `LIKE '%glass%'`. Switch the dialect. Does the result change?
- Which authors have a first name ending in `o`? Use `LIKE '%o %'` (a space follows the first name). How is that different from `LIKE '%o'`?
- Find orders from the second half of 2024 with BETWEEN and two dates.

</TryThis>

**Dialect note:** whether `LIKE` ignores upper and lower case depends on the database. In PostgreSQL,
`'%glass%'` finds nothing, because the titles contain `Glass` with a capital G. In SQLite and MySQL the
same query finds two books. PostgreSQL has `ILIKE` for a search without case. The other two do not
know `ILIKE`, but their `LIKE` already ignores case.

<SqlPanel
snippet={{
		sql: "SELECT title FROM books WHERE title LIKE '%glass%'",
		postgres: "SELECT title FROM books WHERE title ILIKE '%glass%'",
		features: ['caseInsensitiveLike']
	}}
/>

**Takeaway:** `IN` checks a list, `BETWEEN` a range including both ends, `LIKE` a pattern with `%` and `_`.
Add `NOT` for the opposite, and remember that NULL never matches.
