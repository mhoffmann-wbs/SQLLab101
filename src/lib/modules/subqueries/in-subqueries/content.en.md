<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const notOrdered = 'SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)';
	const trap = 'SELECT name FROM employees WHERE id NOT IN (SELECT manager_id FROM employees)';
	const fixed = 'SELECT name FROM employees WHERE id NOT IN (SELECT manager_id FROM employees WHERE manager_id IS NOT NULL)';
	const limited = {
		sql: 'SELECT title FROM books WHERE id IN (SELECT book_id FROM order_items ORDER BY quantity DESC, order_id, book_id LIMIT 3)',
		mysql: 'SELECT title FROM books WHERE id IN (SELECT book_id FROM (SELECT book_id FROM order_items ORDER BY quantity DESC, order_id, book_id LIMIT 3) AS t)',
		features: ['inSubqueryLimit']
	};
</script>

From chapter 3 you know `IN (1, 3)`. Instead of typing the list yourself, let a subquery produce it. A
subquery after IN may give a whole column of values, not just one.

<StepPlayer sql={examples.ordered} start="subquery" />

The subquery gives the `customer_id` of every order: 18 values, with repeats, because some customers
ordered several times. For IN that doesn't matter, it only asks "is the id somewhere in the list?". 8
customers stay.

## NOT IN: who never ordered?

Put NOT in front and you get the opposite, the customers who are not in the list:

<SqlPanel snippet={notOrdered} />

Oliver Smith and Jonas Weber have never placed an order.

## The NOT IN trap with NULL

Now the employees who manage nobody, meaning their id never appears as a `manager_id`:

<SqlPanel snippet={trap} />

You get no rows at all, although some employees clearly manage nobody. The reason is the owner: her
`manager_id` is NULL, so the list contains a NULL. `x NOT IN (2, 1, NULL, …)` means "x is not 2, and not 1,
and not NULL, …", and the comparison with NULL is never TRUE, so the whole condition ends up FALSE or NULL,
never TRUE (the three-valued logic from chapter 4). Every row is removed.

The fix is to keep NULL out of the list:

<SqlPanel snippet={fixed} />

Now you get Aylin Demir, Marco Ricci, Ben Ortiz and Paula Kim. Whenever a NOT IN subquery could return a
NULL, filter it out like this. `NOT EXISTS`, coming in the next module, is the safe alternative.

<TryThis>

- Which books were ordered at least once? Use the `book_id` column of `order_items`.
- Which books were never ordered?
- Which authors wrote a book in the Fiction category? Nest it: the inner subquery finds the category id with `category_id IN (SELECT id FROM categories WHERE name = 'Fiction')`.
- Add DISTINCT inside the subquery of the first example. What does the subquery return now, and does the result change?

</TryThis>

**Dialect note:** IN with a subquery works the same in all three dialects. One exception: MySQL refuses
LIMIT inside a subquery after IN. Wrapping it in a derived table (a subquery in FROM, which comes later in
this chapter) works around it. This query finds the three order items with the largest quantities and
shows their books:

<SqlPanel snippet={limited} />

**Takeaway:** `IN (SELECT …)` lets a subquery produce the list, and repeats in it don't matter. `NOT IN`
finds what is missing, but a single NULL in the list makes it return nothing, so filter NULLs out with
`IS NOT NULL` or use `NOT EXISTS`.
