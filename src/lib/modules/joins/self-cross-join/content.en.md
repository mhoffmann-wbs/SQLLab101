<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const comma = 'SELECT COUNT(*) AS pairs FROM employees, categories';
	const noOn = 'SELECT COUNT(*) AS pairs FROM employees JOIN categories';
</script>

Sometimes the foreign key points into its own table. In `employees`, the column `manager_id` holds the `id`
of another employee: the boss. To list each person with the name of their manager you join the table with
itself. The trick is to use it twice under two different aliases: `e` for the employee and `m` for the
manager.

<StepPlayer sql={examples.managers} start="join" />

In the JOIN step, the same seven rows appear on both sides. For each employee `e`, the join looks for the
row `m` whose `id` equals `e.manager_id`. Aylin Demir has `manager_id = 2`, so she is paired with Felix
Wagner, the row with `id = 2`.

The aliases are not optional here. Without them, `employees.name` would be ambiguous: the employee's name
or the manager's?

Clara Brandt, the owner, has no manager (`manager_id` is NULL). That is why this is a LEFT JOIN: she stays
in the list with an empty manager. With a plain JOIN she would drop out, and you would get 6 rows instead
of 7.

## CROSS JOIN: every row with every row

A **CROSS JOIN** has no ON condition. Every row of the left table is paired with every row of the right
table.

<StepPlayer sql={examples.everyPair} start="join" />

There are 7 employees and 5 categories, so the full join has 7 × 5 = 35 pairs. The WHERE clause then keeps
only the 2 booksellers, and 2 × 5 = 10 rows are left. A cross join is useful when you really want all
combinations: every employee with every category, every size with every colour, every day with every shop.

Be careful with the old comma syntax. `FROM employees, categories` is the same as a CROSS JOIN. If you
forget the condition in a query that was meant to be a real join, the result silently explodes into all
combinations. With larger tables that means millions of rows.

<TryThis>

- Remove `LEFT` from the first query. Whose row disappears, and why?
- Add `m.role AS manager_role` to the SELECT. What is the role of Julia Novak's manager?
- Remove the WHERE from the CROSS JOIN. How many rows come back?
- Which employees are managers? Look for the values that appear in `m.name`.

</TryThis>

The comma form gives the same 35 pairs, with no `CROSS JOIN` anywhere:

<SqlPanel snippet={comma} />

**Dialect note:** CROSS JOIN and the comma syntax work in all three dialects. What differs is a `JOIN`
without `ON`: PostgreSQL rejects it as a syntax error, while SQLite and MySQL accept it and treat it as a
CROSS JOIN. So a forgotten ON can slip through unnoticed in two of the three. Run it and see (switch to
PostgreSQL or SQLite).

<SqlPanel snippet={noOn} />

**Takeaway:** to follow a reference inside one table, join the table with itself under two aliases, and use
`LEFT JOIN` if some rows have no partner. `CROSS JOIN` pairs every row with every row: rows left times rows
right.
