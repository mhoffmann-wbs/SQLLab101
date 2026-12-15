<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { scan, byKey, join, small, noSeqScan, big } from './panels.ts';
</script>

SQL says **what** you want, never **how** to get it. Before a query runs, a part of the database called the **planner** (or optimizer) decides how: read the whole table or use an index, which table of a join comes first, how to sort. The result is the **query plan**. Put **EXPLAIN** in front of a query and the database shows you the plan instead of running the query:

<SqlPanel snippet={scan.snippet} fresh />

Each database prints its plan in its own format, and the panel above shows the right command for the selected dialect. In PostgreSQL, **Seq Scan on books** is a full scan, and the **Filter** line is the condition checked on every row. SQLite says **SCAN books**. Both mean: read every row. There is no index on `price`, so there is no other way. Now look up a book by its primary key:

<SqlPanel snippet={byKey.snippet} fresh />

This time PostgreSQL says **Index Scan using books_pkey** with an **Index Cond**, and SQLite says **SEARCH books USING INTEGER PRIMARY KEY**. Every primary key comes with an index, so the database jumps straight to book 7. As a rule of thumb: _Seq Scan_ / _SCAN_ reads everything, _Index Scan_ / _SEARCH_ jumps.

## A plan, part by part

Plans get longer with joins. Here is the plan for the orders of customer 1, with the customer's name from a join. Select any part to read what it means:

<Lesson />

A PostgreSQL plan is a **tree**. The step at the top produces the result, and each `->` below it is a step that feeds it. Read it from the inside out: the most indented steps run first. Here the database finds customer 1 through the primary key index, and then, for that one customer, scans all orders and keeps those whose `customer_id` is 1. The numbers in brackets are **estimates**, not measurements: the planner guesses rows and costs from statistics, and it picks the plan with the lowest estimated cost. SQLite's plan is shorter: one line per table, in the order of the loops. Run the plan yourself:

<SqlPanel snippet={join.snippet} fresh />

<TryThis>

- Change `WHERE c.id = 1` to `WHERE c.name = 'Emma Schulz'`. Which line changes, and why? (`name` has no index.)
- In PostgreSQL, write **EXPLAIN ANALYZE** instead of EXPLAIN. It really runs the query and adds the actual time and the actual number of rows to each step. Compare `rows=6` with the real number of orders of customer 1.
- Remove the WHERE line. Does the plan still use the primary key?

</TryThis>

## Why doesn't it use my index?

Now create an index on `price` and look at the plan of the first query again:

<SqlPanel snippet={small.snippet} fresh />

SQLite uses the new index right away: **SEARCH books USING INDEX books_price_idx (price&gt;?)**. PostgreSQL still says **Seq Scan**, and it's right. The 16 books fit on one page of the table file. Reading that one page is cheaper than reading the index first and then the table page anyway. PostgreSQL estimates the cost of both plans and takes the cheaper one, so on small tables it often ignores an index. That is not a mistake in your index.

To check whether an index **could** be used, you can tell PostgreSQL to avoid full scans for a moment. The setting `enable_seqscan = off` makes a Seq Scan look extremely expensive (it lasts until the end of the session; here every run starts fresh):

<SqlPanel snippet={noSeqScan.snippet} fresh />

Now the plan reads **Index Scan using books_price_idx**: the index fits the query. If the plan had still shown a Seq Scan, with the line **Disabled: true** under it, no index could have helped. Use this setting only for such experiments, never to make real queries "faster". On a big table, PostgreSQL picks the index on its own. Here is the visits table from the race, 200,000 rows, with an index on `seconds`:

<SqlPanel snippet={big.snippet} fresh />

PostgreSQL chooses a **Bitmap Index Scan**: it first collects the positions of all 334 matching rows from the index, then reads those table pages in the order they are stored (**Bitmap Heap Scan**). That's a variant of the index lookup for when more than a handful of rows match. SQLite simply says **SEARCH … USING INDEX**.

<TryThis>

- In the last panel, change `seconds = 123` to `seconds > 10`. Nearly every row matches now. Which plan does each database choose?
- Remove the `CREATE INDEX` line in the panel above it and run it again in PostgreSQL. What does the plan say now?

</TryThis>

**Dialect note:** PostgreSQL and MySQL use `EXPLAIN`, SQLite uses `EXPLAIN QUERY PLAN`; in SQLite a plain `EXPLAIN` lists the low-level bytecode instructions instead. MySQL prints a table with one row per table: the column **type** says how it reads the table (`ALL` is a full scan, `ref`, `range` and `const` use an index), **key** names the index and **rows** is the estimate. `EXPLAIN ANALYZE` exists in PostgreSQL and in MySQL (8.0.18 and later). It really runs the statement, so be careful with it on an UPDATE or DELETE. SQLite and MySQL have no setting like `enable_seqscan`.

**Takeaway:** **EXPLAIN** shows the plan the database chose. _Seq Scan_ / _SCAN_ reads the whole table; _Index Scan_ / _SEARCH_ / _Bitmap Index Scan_ use an index. A PostgreSQL plan is a tree read from the inside out, with **estimated** costs and rows; SQLite lists one line per table. PostgreSQL picks the cheapest plan it can estimate, which on a tiny table is often the full scan, even if an index exists.
