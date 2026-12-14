<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const swapped = 'SELECT country FROM authors EXCEPT SELECT country FROM customers';
	const nulls = 'SELECT city FROM customers INTERSECT SELECT city FROM customers WHERE id > 5';
	const exceptAll = {
		sql: 'SELECT country FROM customers EXCEPT ALL SELECT country FROM authors',
		sqlite: 'SELECT country FROM customers EXCEPT SELECT country FROM authors',
		features: ['setOpAll']
	};
</script>

UNION adds results together. Two more set operations compare them. Picture two overlapping circles:
INTERSECT keeps what is in the overlap, EXCEPT keeps what is only in the first circle.

## INTERSECT: in both

Which countries have authors **and** customers?

<StepPlayer sql={examples.both} start="setop" />

Germany and the UK appear in both results, so they stay. The rows of the second query are only compared
against, they never end up in the result. Like UNION, INTERSECT removes duplicates, so each country
appears once.

## EXCEPT: in the first, but not in the second

Which countries have customers but no author?

<StepPlayer sql={examples.onlyCustomers} start="setop" />

Italy and France are left. The order matters. Swap the two queries and you ask the opposite question, the
author countries without customers:

<SqlPanel snippet={swapped} />

That gives Japan, Brazil, USA, Nigeria and Portugal.

## Whole rows are compared

With several columns, a row is only "in both" if **all** its values match. And unlike `=`, a set operation
treats two NULLs as the same value, so a NULL row matches a NULL row:

<SqlPanel snippet={nulls} />

Berlin, Manchester and Munich are in both lists, and so is the NULL: the customers without a city.

You can write the same questions with IN, NOT IN or EXISTS from chapter 8. INTERSECT and EXCEPT are often
shorter when you compare whole rows, and EXCEPT has no NOT IN trap with NULL.

<TryThis>

- Which customers (ids) have a shipped order and a cancelled one? Use INTERSECT on `orders.customer_id` with two WHEREs.
- Which customers ordered but never had an order cancelled? Use EXCEPT.
- Which books (ids) are in stock but were never ordered? Compare `books.id` with `order_items.book_id`.
- Write the first example, the customer countries without an author, with NOT IN instead of EXCEPT. Do both give the same rows?

</TryThis>

**Dialect note:** Without ALL, duplicates are removed. With ALL, they count: each row of the second query
cancels one matching row of the first. PostgreSQL and MySQL (8.0.31 and later) have INTERSECT ALL and
EXCEPT ALL. SQLite only has UNION ALL, so its version leaves ALL out. In PostgreSQL this query gives 7 rows:
Germany 5 customers minus 2 authors leaves 3, the UK 3 minus 1 leaves 2, plus Italy and France.

<SqlPanel snippet={exceptAll} />

**Takeaway:** INTERSECT keeps the rows both results share, EXCEPT keeps the rows of the first result that
the second doesn't have, so their order matters. Whole rows are compared, NULLs count as equal, and ALL
turns on counting duplicates where the dialect supports it.
