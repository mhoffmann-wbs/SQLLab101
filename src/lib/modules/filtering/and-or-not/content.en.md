<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import TruthTable from './TruthTable.svelte';
</script>

One condition is often not enough. You want books that are cheap **and** in stock, or customers from
Berlin **or** London. Three words combine conditions: **AND**, **OR** and **NOT**.

**AND** keeps a row only if both conditions are TRUE:

<StepPlayer sql={examples.both} start="where" />

Look at the **Condition** column. A book needs a TRUE for the price test and a TRUE for the stock test.
One FALSE is enough to drop it.

**OR** keeps a row if at least one condition is TRUE:

<StepPlayer sql={examples.either} start="where" />

Now one TRUE is enough. "The Weather Book" has no price, so `price > 25` is NULL for it, but
`stock = 0` is TRUE, and TRUE OR NULL is TRUE. The book stays. NULL gets its own chapter.

**NOT** flips a condition: TRUE becomes FALSE and FALSE becomes TRUE.

<StepPlayer sql={examples.not} start="where" />

Try all combinations yourself:

<TruthTable />

## AND binds tighter than OR

When you mix AND and OR, SQL evaluates AND first, just like multiplication comes before addition. This
query looks like "booksellers or warehouse staff who earn more than 3000":

<StepPlayer sql={examples.noParens} start="where" />

But the database reads it as `role = 'Bookseller'` **OR** (`role = 'Warehouse'` AND `salary > 3000`).
Every bookseller passes, whatever the salary. Parentheses change the grouping:

<StepPlayer sql={examples.parens} start="where" />

Now the salary test applies to both roles, and only one person is left. Whenever you use AND and OR in
one WHERE, add parentheses, even where they are not strictly needed. They make your intention clear.

<TryThis>

- In the OR example, change `OR` to `AND`. How many books are left, and why?
- Combine three conditions: `WHERE price < 15 AND stock > 5 AND published_year >= 2018`.
- In the parentheses example, remove the parentheses again. Which person comes back?
- Write `WHERE NOT (price < 15 AND stock > 5)` on the books table. Do you get the opposite of the AND example?

</TryThis>

You can run a query with parentheses on the real database:

<SqlPanel snippet={examples.parens} />

**Takeaway:** AND needs both conditions, OR needs one, NOT flips the answer. AND is evaluated before
OR, so put parentheses around anything that should belong together.
