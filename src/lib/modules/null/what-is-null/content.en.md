<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import TruthTable3 from './TruthTable3.svelte';
</script>

Some cells in the bookshop are empty. Two customers have no city on file, one has no email, and "The
Weather Book" has no price yet. An empty cell holds **NULL**. NULL is not 0 and not an empty text. It
means **"unknown"**: there is a value in the real world, but the database doesn't know it.

That sounds harmless until you compare. Which customers do **not** live in Berlin?

<StepPlayer sql={examples.notBerlin} start="where" />

There are 10 customers and 2 of them live in Berlin, yet only 6 rows come out. Look at the
**Condition** column for Lucas Martin and Jonas Weber. Their city is NULL, so the database can't tell
whether it is Berlin. `NULL <> 'Berlin'` is not TRUE and not FALSE; it is **NULL**. WHERE keeps only
TRUE, so both rows are dropped.

## A row that never shows up

Here are the books that cost more than 15:

<StepPlayer sql={examples.pricey} start="where" />

And here is the opposite, with NOT in front:

<StepPlayer sql={examples.notPricey} start="where" />

7 books plus 8 books make 15, but the shop sells 16. "The Weather Book" is in neither list. Its price
is unknown, so `price > 15` is NULL, and NOT NULL is still NULL: if you don't know whether something is
true, you also don't know whether it is false.

## Three answers instead of two

With NULL, every condition has three possible answers: TRUE, FALSE and NULL. AND and OR still work, but
they need a rule for NULL. Pick values for A and B:

<TruthTable3 />

A useful way to read it: NULL could be TRUE or FALSE. `NULL OR TRUE` is TRUE either way, so SQL says
TRUE. `NULL AND TRUE` depends on the unknown value, so it stays NULL. `NULL AND FALSE` is FALSE either
way.

## The `= NULL` trap

Which customer has no email? The obvious attempt:

<StepPlayer sql={examples.equalsNull} start="where" />

No rows at all, and no error either. `email = NULL` asks "is this email equal to an unknown value?" The
answer is unknown for every row, even for Sofia Rossi, whose email really is missing. The next module
shows the test that works.

<TryThis>

- In the first example, change `<>` to `=`. Do Lucas Martin and Jonas Weber show up now?
- Count the rows of both price queries again after changing `15` to `20`. Is "The Weather Book" still missing?
- In the truth table, find all combinations where A AND B is NULL. What do they have in common?
- Replace `email = NULL` with `email <> NULL`. How many rows do you get?

</TryThis>

You can try the comparison on the real database:

<SqlPanel snippet={examples.notBerlin} />

**Dialect note:** NULL behaves the same in PostgreSQL, SQLite and MySQL here. All three use three-valued
logic in WHERE. They differ in where NULL goes when you sort (chapter 3) and in a few functions (later in
this chapter).

**Takeaway:** NULL means "unknown". Any comparison with NULL gives NULL, and WHERE drops NULL just like
FALSE. So a row with a NULL can be missing from a list and from its opposite.
