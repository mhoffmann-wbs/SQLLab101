<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Sometimes the value you want depends on a condition: a book is "cheap" below a price, "normal" below
another, "expensive" otherwise. **CASE** is SQL's if-else. It checks conditions one after another and
returns the value of the first one that is TRUE.

<StepPlayer sql={examples.band} start="result" />

Look at the **band** column. For every row, SQL tries the `WHEN` conditions from top to bottom and stops at
the first TRUE one. "The Silent Shore" costs 14.90: `price < 12` is FALSE, `price < 20` is TRUE, so it gets
'normal' and the checks end. **ELSE** is what you get when no `WHEN` is TRUE. **END** closes the CASE.

The order matters. If you put `WHEN price < 20` first, every book under 20 would be 'normal', and the
`price < 12` line would never be reached.

## The simple form

When you only compare one column with fixed values, you can write the column once, right after `CASE`:

<StepPlayer sql={examples.label} start="result" />

`CASE status WHEN 'shipped' THEN 'done' …` means the same as `WHEN status = 'shipped'`. Orders with a status
that isn't listed, like 'cancelled', get the ELSE value 'stopped'. Without an ELSE, they would get NULL.

## The NULL trap

Look at "The Weather Book" in the first example. It has no price, but it is labelled 'expensive'. Why?
`price < 12` is NULL, not TRUE, and `price < 20` is NULL too. A WHEN only counts when it is TRUE, so both
are skipped, and the row falls through to ELSE. The fix: handle NULL first, with its own WHEN.

<TryThis>

- Add `WHEN price IS NULL THEN 'no price'` as the first line of the band example. What does "The Weather Book" get now?
- Swap the first two WHEN lines. What happens to the cheap books?
- Remove the `ELSE` line. Which rows turn NULL?
- Add a fourth band: `WHEN price < 25 THEN 'pricey'` before the ELSE.

</TryThis>

You can run it on the real database:

<SqlPanel snippet={examples.band} />

## CASE in ORDER BY

CASE works wherever a value is allowed, also in ORDER BY. Sort the books alphabetically, but put the sold
out ones at the end:

<StepPlayer sql={examples.soldOutLast} start="orderBy" />

Look at the sorted table: the CASE gives 0 to books in stock and 1 to books with `stock = 0`, so sold out
books go last. Within each group the title decides: "A Map of Tea", "The Weather Book" and "Untitled Draft"
end up at the bottom in that order.

**Dialect note:** CASE works the same in PostgreSQL, SQLite and MySQL. Only what's around it can differ,
for example how NULL sorts without a CASE, or `IIF()` and `IF()` as shorter versions in SQLite and MySQL.
`CASE` itself is the one that works everywhere, so you can stick with it.

**Takeaway:** `CASE WHEN … THEN … ELSE … END` returns the value of the first WHEN that is TRUE. The order
matters, a NULL condition is not TRUE, and without ELSE you get NULL.
