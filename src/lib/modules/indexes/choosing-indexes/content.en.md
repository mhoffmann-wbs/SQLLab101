<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { list, fk, pending, secondColumn, lower, lowerFixed, drop } from './panels.ts';
</script>

An index makes some queries fast, but it isn't free, and it only helps queries that fit it. Before you create one, ask three questions. Which queries are slow? Which columns do they search, join or sort by? And does an index on those columns actually fit those queries? This module goes through the usual cases, and EXPLAIN shows each answer. (In PostgreSQL, the panels switch off full scans with `enable_seqscan = off`, so you can see whether an index fits even on the small bookshop tables.)

## What you already have

A **primary key** and every **UNIQUE** column get an index automatically: the database needs one to check that no value repeats. Here are the indexes of `customers`:

<SqlPanel snippet={list.snippet} fresh />

PostgreSQL lists two: `customers_pkey` for `id` and `customers_email_key` for the UNIQUE `email`. SQLite lists only the index for `email`, named `sqlite_autoindex_customers_1`. In SQLite an `INTEGER PRIMARY KEY` is the row id the table itself is sorted by, so it needs no separate index. Looking up a customer by `id` or by `email` is fast already.

## Foreign keys: the index you have to add

A **foreign key** gets no index in PostgreSQL and SQLite, yet joins use exactly these columns. In the previous module, the plan for "customer 1 and their orders" read every order to find those with `customer_id = 1`. Add an index on the foreign key and look again:

<SqlPanel snippet={fk.snippet} fresh />

Now both steps of the join are lookups: **Index Scan using orders_customer_idx** in PostgreSQL, **SEARCH o USING INDEX orders_customer_idx** in SQLite. Indexing the foreign keys you join on is the most common index you will create yourself.

## Several columns: the order matters

An index can hold several columns. `CREATE INDEX orders_status_date_idx ON orders (status, ordered_on)` sorts the entries by `status` and, within each status, by `ordered_on`, like a phone book sorted by last name and then first name. Pick a query and see which entries it needs:

<Lesson />

A condition on the **first** column finds one unbroken run of entries, and a condition on both columns narrows that run further. Within the run, the dates are already in order, so "pending orders, oldest first" needs no extra sorting step. A condition only on the **second** column is scattered over every status: just as a phone book sorted by last name doesn't help you find everyone called "Anna". Here is the first case:

<SqlPanel snippet={pending.snippet} fresh />

One index step and nothing else: no **Sort** in PostgreSQL and no **USE TEMP B-TREE FOR ORDER BY** in SQLite. SQLite even says **COVERING INDEX**: the index holds every column the query needs (`id` is part of each entry), so the table is not read at all. Now the second case:

<SqlPanel snippet={secondColumn.snippet} fresh />

SQLite says **SCAN … USING COVERING INDEX**: it reads the whole index from start to end, which is a full scan of a smaller structure. PostgreSQL (version 18 and later) shows an Index Scan here, but it is a _skip scan_: it jumps into the index once for each status. That pays off only when the first column has few different values. The rule of thumb: **put the column you test with = first**, then the column you test with a range or sort by.

<TryThis>

- In the last panel, add `status = 'shipped' AND` to the WHERE line. How does SQLite's plan change?
- Create the index as `(ordered_on, status)` instead and run both panels again. Which query is helped now?

</TryThis>

## A function hides the column

An index stores the values of a column. A condition that changes the column first, like `LOWER(email)`, asks about other values, so the index on `email` can't help:

<SqlPanel snippet={lower.snippet} fresh />

PostgreSQL falls back to a **Seq Scan** even with full scans switched off (**Disabled: true**), and SQLite says **SCAN customers**. The same happens with arithmetic (`price * 2 > 40`) and with a LIKE pattern that starts with `%`. If you write such a condition often, index the expression itself:

<SqlPanel snippet={lowerFixed.snippet} fresh />

The index now stores `LOWER(email)` for every row, and the plan uses it. The condition has to match the indexed expression exactly: `LOWER(email)` uses this index, `UPPER(email)` doesn't.

## What an index costs

Each index is a sorted copy of its columns. It takes space, and **every INSERT, DELETE and every UPDATE of an indexed column** has to change the index too. With five indexes on a table, a new row means six writes. So index what your queries really search, join and sort by, and not every column just in case. An index also helps little on a column with only a few different values, such as `status` alone: if a value matches half the table, reading the table is cheaper, and the planner knows that. An index you don't need anymore is removed with **DROP INDEX**:

<SqlPanel snippet={drop.snippet} fresh />

After the DROP, only the primary key index is left in PostgreSQL, and SQLite lists no index for `books` at all.

**Dialect note:** PostgreSQL and SQLite never index a foreign key on their own; MySQL creates an index for every FOREIGN KEY. MySQL writes an expression index with an extra pair of parentheses, `((LOWER(email)))`, and DROP INDEX there needs the table: `DROP INDEX books_price_idx ON books`. Each database lists indexes in its own catalog: `pg_indexes` in PostgreSQL, `sqlite_master` in SQLite, `SHOW INDEX FROM …` in MySQL.

**Takeaway:** primary keys and UNIQUE columns are indexed already; **foreign keys** you join on usually need an index you create yourself. In a **composite index**, the column you test with `=` goes first, and the index then also delivers the rows sorted by the next column. A function or calculation on a column hides it from its index, unless you **index the expression**. Every index slows down writes and takes space, so create the ones your queries use, check with EXPLAIN, and drop the ones you don't need.
