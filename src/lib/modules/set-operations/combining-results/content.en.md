<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const badSort = "SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'category' FROM categories ORDER BY LENGTH(name)";
	const wrapped = "SELECT name, kind FROM (SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'category' FROM categories) AS t ORDER BY LENGTH(name), name";
	const limited = 'SELECT city FROM customers UNION SELECT country FROM authors ORDER BY 1 LIMIT 5';
	const three = "SELECT country FROM authors UNION SELECT country FROM customers UNION SELECT 'Peru'";
	const fullJoin = {
		sql: 'SELECT c.name, b.title FROM books b FULL JOIN categories c ON c.id = b.category_id',
		mysql: 'SELECT c.name, b.title FROM books b LEFT JOIN categories c ON c.id = b.category_id UNION SELECT c.name, b.title FROM books b RIGHT JOIN categories c ON c.id = b.category_id',
		features: ['fullJoin']
	};
	const mixed = {
		sql: "SELECT country FROM authors UNION SELECT country FROM customers INTERSECT SELECT 'UK'",
		features: ['setOpPrecedence']
	};
</script>

A set operation gives you one combined list. Often you want that list in a sensible order, or only its
first few rows. The rule is simple: **ORDER BY** and **LIMIT** go at the very end, and they apply to the
whole combined result, not to the last SELECT.

<StepPlayer sql={examples.sorted} start="orderBy" />

Both queries run first, and UNION ALL stacks their rows: 8 authors and 5 categories make 13 rows. Only then
does ORDER BY sort all 13 together by `name`, so the categories Cooking and Fiction end up between the
authors. The column `kind` is the label you met in the first module of this chapter.

## What you can sort by

After the last SELECT there is no table any more, only the combined result. So ORDER BY may only use its
columns: by the **name** from the first query (`name`) or by **position** (`ORDER BY 1`). An expression
such as `LENGTH(name)` is an error:

<SqlPanel snippet={badSort} />

PostgreSQL says "invalid UNION/INTERSECT/EXCEPT ORDER BY clause", SQLite says "1st ORDER BY term does not
match any column in the result set". If you need such a sort, put the combined result in a subquery, as in
chapter 8, and sort outside:

<SqlPanel snippet={wrapped} />

## LIMIT counts on the combined result

LIMIT works the same way. Here is the start of one sorted list of cities and countries:

<SqlPanel snippet={limited} />

You get 5 rows. One customer has no city, so the list contains a NULL. Where it sorts depends on the
dialect: PostgreSQL puts NULL last in ascending order, so it doesn't appear in the first 5 and the list
starts with Berlin, Brazil, Germany, Hamburg and Japan. SQLite puts NULL first, so the NULL row comes
before Berlin and Japan drops out.

## More than two queries

You can chain as many queries as you like. Without parentheses they are combined from left to right:

<SqlPanel snippet={three} />

The 7 countries of the authors and those of the customers give 9 different countries together. Peru is
new, so the result has 10 rows.

## Rebuilding FULL JOIN for MySQL

In chapter 7 you saw that MySQL has no FULL OUTER JOIN. A set operation fills the gap: a LEFT JOIN keeps
every book, a RIGHT JOIN keeps every category, and UNION merges the two. Switch the dialect to MySQL to
see its version:

<SqlPanel snippet={fullJoin} />

The LEFT JOIN brings the book without a category, "Untitled Draft". The RIGHT JOIN brings the empty
category Poetry. Every other row is in both results, and UNION (not UNION ALL) removes those doubles. You
get 17 rows, the same as the FULL JOIN.

<TryThis>

- Show the five most expensive books and the five cheapest in one list. LIMIT inside a branch needs a derived table: `SELECT * FROM (SELECT title, price FROM books WHERE price IS NOT NULL ORDER BY price DESC LIMIT 5) AS a UNION ALL SELECT * FROM (… ASC LIMIT 5) AS b`.
- Sort the list of authors and categories by `kind` first and then by `name`.
- Sort the same list by position with `ORDER BY 2 DESC`. What changes?

</TryThis>

**Dialect note:** Mixing different operators in one query is where dialects differ. Look at the order of
the steps:

<StepPlayer sql={examples.precedence} start="setop" />

<SqlPanel snippet={mixed} />

PostgreSQL and MySQL do INTERSECT first, like × before +: the authors' countries UNION (the customers'
countries INTERSECT 'UK'). The result is all 7 author countries. SQLite simply goes from left to right:
(authors UNION customers) INTERSECT 'UK'. The result is just UK. Don't rely on this. Split a mixed
operation into steps with WITH (chapter 8), so that the order is written down and the same everywhere.

**Takeaway:** ORDER BY and LIMIT at the end apply to the whole combined result, and you can only sort by
its columns (name or position); wrap it in a subquery for anything else. Several queries are combined from
left to right, a LEFT JOIN UNION a RIGHT JOIN replaces FULL JOIN in MySQL, and mixed operators are best
split into steps.
