<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import examples, { setup } from './examples.ts';

	const tagged = String.raw`${setup};
CREATE TABLE tags (
  id INTEGER PRIMARY KEY,
  label TEXT NOT NULL
);
CREATE TABLE book_tags (
  book_id INTEGER,
  tag_id INTEGER,
  PRIMARY KEY (book_id, tag_id)
);
INSERT INTO tags (id, label) VALUES
  (1, 'cosy'), (2, 'classic'), (3, 'crime'),
  (4, 'not cosy'), (5, 'cosy-crime'), (6, 'travel');
INSERT INTO book_tags (book_id, tag_id) VALUES
  (1, 1), (1, 2), (2, 3), (2, 4),
  (3, 5), (4, 2), (4, 6), (5, 1);
SELECT b.title
FROM books_flat b
JOIN book_tags bt ON bt.book_id = b.id
JOIN tags t ON t.id = bt.tag_id
WHERE t.label = 'cosy'
ORDER BY b.id;
SELECT t.label, COUNT(*) AS books
FROM tags t
JOIN book_tags bt ON bt.tag_id = t.id
GROUP BY t.label
ORDER BY books DESC, t.label`;
	const lines = String.raw`CREATE TABLE order_lines (
  order_id INTEGER,
  book_id INTEGER,
  quantity INTEGER,
  book_title TEXT,
  PRIMARY KEY (order_id, book_id)
);
INSERT INTO order_lines
  (order_id, book_id, quantity, book_title)
SELECT oi.order_id, oi.book_id, oi.quantity, b.title
FROM order_items oi
JOIN books b ON b.id = oi.book_id;
UPDATE order_lines
SET book_title = 'The Silent Shore 2'
WHERE order_id = 1 AND book_id = 1;
SELECT book_id, book_title, COUNT(*) AS order_lines
FROM order_lines
WHERE book_id = 1
GROUP BY book_id, book_title
ORDER BY book_title`;
	const price = String.raw`SELECT oi.order_id, b.title, oi.unit_price,
       b.price AS list_price
FROM order_items oi
JOIN books b ON b.id = oi.book_id
WHERE b.price <> oi.unit_price
ORDER BY oi.order_id`;
	const cities = String.raw`SELECT city, country, COUNT(*) AS customers
FROM customers
WHERE city IS NOT NULL
GROUP BY city, country
ORDER BY city`;
	const drift = String.raw`UPDATE customers
SET country = 'Deutschland'
WHERE id = 1;
SELECT city, country, COUNT(*) AS customers
FROM customers
WHERE city = 'Berlin'
GROUP BY city, country
ORDER BY country`;
	const strict = String.raw`CREATE TABLE cities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL
);
INSERT INTO cities (id, name, country) VALUES
  (1, 'Berlin', 'Germany'), (2, 'Hamburg', 'Germany'),
  (3, 'Munich', 'Germany'), (4, 'London', 'UK'),
  (5, 'Manchester', 'UK'), (6, 'Rome', 'Italy');
CREATE TABLE customers3 (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city_id INTEGER REFERENCES cities (id)
);
INSERT INTO customers3 (id, name, city_id)
SELECT c.id, c.name, ci.id
FROM customers c
LEFT JOIN cities ci ON ci.name = c.city;
SELECT c.name, ci.name AS city, ci.country
FROM customers3 c
LEFT JOIN cities ci ON ci.id = c.city_id
ORDER BY c.id`;
</script>

In the last module you saw what goes wrong when everything sits in one big table: the anomalies. **Normal forms** are
rules of thumb that tell you how to avoid them. Each rule fixes one kind of repetition. You don't need the formal
definitions; one bookshop example per rule is enough.

To follow them you need one idea: a column **depends on** another when knowing the second tells you the first. If you
know the `book_id`, you know the title. If you know the `city`, you know the country.

## 1NF: one value per cell

A cell holds one value. No lists in a text column, and no repeating column groups such as `author1`, `author2`, `author3`.

Here is a `books_flat` table that squeezes all tags of a book into one text cell. Say you want every cosy book:

<StepPlayer sql={examples.cosy} {setup} start="where" />

The **FROM** step shows the five books. In the **WHERE** step the rows 1, 2, 3 and 5 pass the test, so four books come
back. Only books 1 and 5 are cosy. Book 2 is tagged `not cosy` and book 3 `cosy-crime`: both contain the text
`cosy`, so `LIKE '%cosy%'` can't tell them apart. And counting how many books each tag has is worse: you would have to cut the strings apart.

The cure is what you learned about many-to-many relationships: give tags their own table and link them with a junction table. The panel builds it and asks again. This time the answer is exact, and counting per tag is a plain GROUP BY:

<SqlPanel snippet={tagged} fresh />

The first result lists exactly two books: _The Silent Shore_ and _The Salt Road_. The second counts `cosy` and `classic` twice each, and `not cosy` and `cosy-crime` as tags of their own.

<TryThis>

- In the StepPlayer, change `'%cosy%'` to `'cosy'`. Which books pass now, and which cosy book do you lose?
- In the panel, add `(5, 2)` to the `book_tags` values. What changes in the count for `classic`?
- Why can't you add the same tag twice to one book? (Look at the primary key of `book_tags`.)

</TryThis>

## 2NF: the whole key

This rule matters when a table has a **composite key**: a primary key of several columns. Every other column has to depend on
the **whole** key, not on a part of it.

Suppose the bookshop stored order lines with a copy of the title. The key is `(order_id, book_id)`, but `book_title` depends on `book_id` only: whatever the order, book 1 is always _The Silent Shore_. The title is repeated in every line that mentions the book. The panel builds this table from the real data and then renames the title in one line only:

<SqlPanel snippet={lines} fresh />

Book 1 now has two titles: two lines say _The Silent Shore_, one says _The Silent Shore 2_. That is the update anomaly from the last module. The fix: the title lives in `books`, once. An order line keeps only the key and what is about the order itself.

The bookshop's real `order_items` table does it right. It also keeps `unit_price`, and that is not a mistake. The price at the time of the sale is a fact about the order line, not about the book. The list price may change tomorrow; the order must not. Order 13 shows it:

<SqlPanel snippet={price} />

Order 13 sold _Quiet Engines_ for 16.00, below the list price of 18.00. This is a different fact, so it belongs in the order line. The test is not "does the value look similar to another column?" but "does it depend on the whole key?".

## 3NF: nothing but the key

No non-key column may depend on another non-key column. If it does, the value is known only _through_ that column (a **transitive dependency**).

The bookshop's own `customers` table breaks this rule. `country` follows from `city`, and `city` from the customer. Group by both and see:

<SqlPanel snippet={cities} />

Every city appears with exactly one country, over and over: Berlin is always Germany. That is the dependency, visible in the data. It also opens the door to the familiar anomaly: if one Berlin customer is changed alone, the city has two countries.

<SqlPanel snippet={drift} fresh />

The strict 3NF design has a `cities` table (city, country) and customers point to a city. The panel builds it:

<SqlPanel snippet={strict} fresh />

You get the same names, cities and countries back, but each city's country is stored once. Look at Lucas Martin and Jonas Weber, though: they have no city, so their country is lost. In the real table `country` is required and `city` optional. The strict design would need country on the customer after all, which shows why this split isn't free.

## The three rules in one picture

Pick a normal form and compare the table before and after the fix:

<Lesson />

## When to stop

A rule of thumb to remember: every fact in one place: **the key, the whole key, and nothing but the key.**

Normalising is a tool, not a goal. The bookshop keeps `city` and `country` together on purpose:

- Queries stay simple: no join needed to print an address.
- The data rarely changes, so the anomaly rarely bites.
- A customer's country is often a fact of its own (billing, shipping), not only a lookup.

Decide on purpose. Break a rule when you know which anomaly you accept and why. Do not break it by accident. Splitting further than you need
costs joins on every query, and not splitting costs anomalies. The tables for `tags` and `books` were worth it; the table for `cities` is a judgement call.

<TryThis>

- Look at `order_items`: why is `quantity` fine there, although it is not part of the key? (Does it depend on the whole key?)
- In the 2NF panel, remove the `UPDATE` statement. Does the last query still return two rows?
- Run the `drift` idea for another city: change one London customer's country to `England`. How does the grouped result change?

</TryThis>

**Dialect note:** Normal forms are about the design, not the syntax, so they are the same in PostgreSQL, SQLite and MySQL. Only the display
differs: in the order 13 query, PostgreSQL shows the prices as `16.00` and `18.00`, SQLite as `16` and `18`.

**Takeaway:** 1NF: one value per cell, no lists (use a junction table). 2NF: every column depends on the whole key
(move the title to `books`). 3NF: no column depends on a non-key column (a `cities` table). Each rule removes one repetition
and with it one anomaly. Stop when the next split costs more in joins than it saves in safety, and know why you
did.
