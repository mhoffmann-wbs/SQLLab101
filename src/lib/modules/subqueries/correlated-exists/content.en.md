<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const notExists = 'SELECT c.name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)';
	const noReports = 'SELECT e.name FROM employees e WHERE NOT EXISTS (SELECT 1 FROM employees x WHERE x.manager_id = e.id)';
	const inSelect = 'SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders FROM customers c';
</script>

Which books are more expensive than the average of **their own category**? The average is different for
every category, so a subquery with one fixed answer won't do. It has to know which book it is working for.
It can: inside the subquery you may use columns of the outer query. Such a subquery is called
**correlated**.

<StepPlayer sql={examples.aboveCategory} start="where" />

Look at the WHERE step. The extra **subquery** column shows what the inner query gave for each book: the
average price of that book's category. `x.category_id = b.category_id` is the link. It reads `b`, a table
of the outer query, so the database runs the subquery again for every outer row. Then the price is compared
with that row's own number. Six of the 16 books stay.

Both `books b` and `books x` are the same table, so the aliases are not decoration here: they tell the two
apart. `b` is the row being checked, `x` are the rows the average is taken over.

Find book 13, "Untitled Draft". It has no category, so the subquery compares `x.category_id` with NULL,
finds no rows, and AVG of nothing is NULL. A price is never greater than NULL, so the book is removed.

## EXISTS: is there at least one?

Often you don't need a value from the subquery at all, only the answer to "is there anything?". That's what
**EXISTS** does: it is TRUE if the subquery finds at least one row, and FALSE if it finds none.

<StepPlayer sql={examples.pending} start="where" />

For every customer, the subquery looks for an order of theirs with status `pending`. Three customers have
one: Mia Wong, Lucas Martin and Hannah Klein. It doesn't matter what the subquery selects, only whether a
row comes back. `SELECT 1` is the usual way to write that; any other value would give the same result.
Unlike a JOIN, EXISTS can't repeat a customer when they have several pending orders: each customer is
checked once.

## NOT EXISTS

Put NOT in front and you get the opposite: customers for whom no row is found.

<SqlPanel snippet={notExists} />

That is the anti-join from the LEFT JOIN module, written differently: the two customers who have never
ordered, Oliver Smith and Jonas Weber.

In the previous module you saw that `NOT IN` breaks as soon as the list contains a NULL. `NOT EXISTS` has
no such trap. It only asks whether a row was found, and a NULL can't match anything anyway. Try it on the
employees: who manages nobody? `manager_id` of the owner is NULL, and it still works.

<SqlPanel snippet={noReports} />

The four employees who have nobody reporting to them: Aylin Demir, Marco Ricci, Ben Ortiz and Paula Kim.

## A correlated subquery in SELECT

A correlated subquery that returns one value can also stand in the SELECT list, as a column of its own:

<SqlPanel snippet={inSelect} />

Every customer appears with their number of orders, and the two without orders get 0. Compare this with
`LEFT JOIN` plus `COUNT(o.id)` from chapter 7: same result, different route.

<TryThis>

- Which authors have at least one book with `stock = 0`? Use `EXISTS` on `books`.
- Which categories have no books? Use `NOT EXISTS`.
- Show every employee with the number of people who report to them.
- Find the most expensive book in each category: `price = (SELECT MAX(x.price) …)` for its own category.

</TryThis>

**Dialect note:** Correlated subqueries and EXISTS work the same in PostgreSQL, SQLite and MySQL. They read
like "for each row, run this query", but that is only how you think about them. The database is free to
execute them more cleverly, for example like a join. The result is always the same.

**Takeaway:** A correlated subquery uses a column of the outer row, so it runs once per row, and aliases
tell the two copies of a table apart. `EXISTS` only asks whether the subquery finds any row, and `NOT EXISTS`
finds the rows without a partner, with no NULL trap.
