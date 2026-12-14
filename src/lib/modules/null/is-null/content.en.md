<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

`email = NULL` finds nothing, because a comparison with an unknown value is unknown. To ask whether a
value is missing, SQL has its own test: **IS NULL**. It never answers NULL, only TRUE or FALSE.

<StepPlayer sql={examples.noEmail} start="where" />

Now the **Condition** column is TRUE for Sofia Rossi and FALSE for everyone else. No row gets NULL, so
nothing falls through the cracks.

**IS NOT NULL** is the opposite: it keeps the rows that have a value.

<StepPlayer sql={examples.hasCity} start="where" />

## Bringing the unknown rows back

In the previous module, `city <> 'Berlin'` lost the two customers without a city. If you want them in
the list, say so with OR:

<StepPlayer sql={examples.orUnknown} start="where" />

For Lucas Martin the first part is NULL and the second is TRUE. NULL OR TRUE is TRUE, so he stays. Now
the list has 8 rows: everyone except the two people who live in Berlin.

## The NOT IN trap

`NOT IN` is short for several `<>` joined with AND. That makes a NULL in the list dangerous:

<StepPlayer sql={examples.notIn} start="where" />

Every row is dropped. For London, `city <> 'Berlin'` is TRUE, but `city <> NULL` is NULL, and TRUE AND
NULL is NULL. No row can ever pass. You would rarely type NULL into a list yourself, but the list can
come from a query (chapter 8), and then one missing value empties your result.

<TryThis>

- Change the first example to `WHERE email IS NOT NULL`. How many customers have an email?
- Find the books without a category: `SELECT title FROM books WHERE category_id IS NULL`.
- Which employee has no manager? Look in the `employees` table at `manager_id`.
- In the NOT IN example, remove `, NULL` from the list. Which rows come back, and which are still missing?

</TryThis>

You can run the OR version on the real database:

<SqlPanel snippet={examples.orUnknown} />

**Dialect note:** PostgreSQL and SQLite have a shorter way to say "different, and count NULL as an
ordinary value": `IS DISTINCT FROM`. It never gives NULL. MySQL writes `<=>` for "equal, NULL included"
and puts NOT in front for "different". Switch the dialect to see the MySQL form.

<SqlPanel
snippet={{
		sql: "SELECT name, city FROM customers WHERE city IS DISTINCT FROM 'Berlin'",
		mysql: "SELECT name, city FROM customers WHERE NOT (city <=> 'Berlin')",
		features: ['nullSafeEqual']
	}}
/>

**Takeaway:** test for missing values with `IS NULL` and `IS NOT NULL`, never with `= NULL`. If rows with
NULL belong in your result, add `OR column IS NULL`. And keep NULL out of `NOT IN` lists.
