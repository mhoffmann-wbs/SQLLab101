<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const noRating = `${setup};
INSERT INTO reviews (id, book_id, body) VALUES (1, 1, 'No stars yet')`;
	const badRating = `${setup};
INSERT INTO reviews (id, book_id, rating) VALUES (1, 1, 6)`;
	const dupId = `${setup};
INSERT INTO reviews (id, book_id, rating) VALUES (1, 1, 5), (1, 2, 4)`;
	const dupPair = `${setup};
INSERT INTO reviews (id, book_id, rating, body) VALUES (1, 1, 5, 'Loved it');
INSERT INTO reviews (id, book_id, rating, body) VALUES (2, 1, 4, 'Loved it')`;
	const pairOk = `${setup};
INSERT INTO reviews (id, book_id, rating, body)
VALUES (1, 1, 5, 'Loved it'), (2, 2, 4, 'Loved it'), (3, 1, 4, 'Solid');
SELECT id, book_id, body FROM reviews`;
	const nulls = `${setup};
INSERT INTO reviews (id, book_id, rating, body) VALUES (1, 1, 5, NULL), (2, 1, 4, NULL);
SELECT id, book_id, body FROM reviews`;
	const defNull = `${setup};
INSERT INTO reviews (id, book_id, rating, helpful) VALUES (1, 1, 5, NULL), (2, 1, 4, 7);
INSERT INTO reviews (id, book_id, rating) VALUES (3, 2, 5);
SELECT id, helpful FROM reviews`;
	const update = `${setup};
INSERT INTO reviews (id, book_id, rating) VALUES (1, 1, 5);
UPDATE reviews SET rating = 0 WHERE id = 1`;
	const noId = {
		sql: `${setup};
INSERT INTO reviews (book_id, rating) VALUES (1, 5);
SELECT id, book_id, rating FROM reviews`,
		features: ['autoId']
	};
</script>

A table doesn't just store rows, it can also **refuse** them. You declare rules next to the columns, and the
database checks every INSERT and UPDATE against them. These rules are called **constraints**. Here is the
`reviews` table again, now with rules:

```sql
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER NOT NULL
    CHECK (rating BETWEEN 1 AND 5),
  body VARCHAR(200),
  helpful INTEGER DEFAULT 0,
  UNIQUE (book_id, body)
)
```

We insert two reviews and leave out `helpful`:

<StepPlayer sql={examples.add} {setup} start="insert" />

The table was created with the rules above (the step-through runs that statement first, out of sight). The **VALUES** step shows what you typed,
four values per row. In the next step the rows arrive, and `helpful` is filled in with `0`. Nobody typed it: that is the
**DEFAULT**, the value a column gets when the INSERT leaves it out. Without a DEFAULT it would be NULL.

<TryThis>

- Click **Change the query** and add `helpful` to the column list with a value of `3` for review 1. What does the table show?
- Add a third row with `rating` 6. What does the step-through show?
- Give both rows the same `id`. What stops the insert?

</TryThis>

## NOT NULL: a value is required

`rating` is NOT NULL, so every review needs one. A review without a rating is refused:

<SqlPanel snippet={noRating} fresh />

The error names the column. Without NOT NULL the same row would be accepted and `rating` would be NULL.

## CHECK: a condition must hold

`CHECK (rating BETWEEN 1 AND 5)` accepts a row only if the condition is TRUE. Six stars are one too many:

<SqlPanel snippet={badRating} fresh />

CHECK also guards UPDATE: setting an existing rating to 0 fails in the same way.

<SqlPanel snippet={update} fresh />

A condition that is NULL passes a CHECK, because only FALSE refuses a row. That is why `rating` is also NOT NULL.

## PRIMARY KEY and UNIQUE: no duplicates

A PRIMARY KEY means NOT NULL **and** UNIQUE: every row needs an id, and no id may appear twice.

<SqlPanel snippet={dupId} fresh />

**UNIQUE** does the same for other columns. `UNIQUE (book_id, body)` is about the **pair**: the same text
for the same book can't be posted twice.

<SqlPanel snippet={dupPair} fresh />

The same text on a different book is fine, and so is a different text on the same book:

<SqlPanel snippet={pairOk} fresh />

All three rows are accepted. UNIQUE also lets NULL through as often as you like: two NULLs are not
"the same value", they are two unknowns.

<SqlPanel snippet={nulls} fresh />

## DEFAULT, and the difference to NULL

A DEFAULT only applies when you **leave the column out**. If you write NULL yourself, you get NULL:

<SqlPanel snippet={defNull} fresh />

Review 1 gets NULL (you asked for it), review 2 gets 7, review 3 gets 0 (left out).

<TryThis>

- In the NOT NULL panel, add `rating` back with a value of 3. Does the row go in?
- In the PRIMARY KEY panel, change the second id to 2. Both rows are accepted now. Why?
- In the CHECK panel, write `5` instead of `6`, then `NULL`. What happens with NULL, and which rule stops it?

</TryThis>

**Dialect note:** All three dialects enforce NOT NULL, UNIQUE, PRIMARY KEY and CHECK, only the error texts differ:
PostgreSQL says `new row for relation "reviews" violates check constraint "reviews_rating_check"`, SQLite says
`CHECK constraint failed: rating BETWEEN 1 AND 5`, and MySQL says `Check constraint 'reviews_chk_1' is violated.` (MySQL
enforces CHECK since version 8.0.16.) One more difference: a primary key column named `id` of type INTEGER is
numbered automatically in SQLite, even if you pass NULL. PostgreSQL and MySQL reject the missing id here, because the column is not
auto-numbered unless you declare it so:

<SqlPanel snippet={noId} fresh />

**Takeaway:** Constraints are rules the table enforces on every row. NOT NULL requires a value, UNIQUE (also over
two columns) forbids duplicates, CHECK requires a condition to hold, and PRIMARY KEY is NOT NULL plus UNIQUE. DEFAULT
fills in a value when you leave the column out. A row that breaks a rule makes the whole statement fail.
