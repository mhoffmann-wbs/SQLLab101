<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { autocommit, placeOrder, rollback } from './panels.ts';
</script>

Some changes take more than one statement. When a customer buys a book, the shop needs a new row in `orders`, a row in `order_items` and one copy less in `books`. These three belong together: an order without its item, or a copy gone from stock without any order, is wrong data. Now look at what happens when the second statement fails. Order 19 doesn't exist yet, so the foreign key refuses the item:

<SqlPanel snippet={autocommit.snippet} fresh continueOnError />

The item was refused, but the first UPDATE is saved anyway: the stock went from 2 to 1 for a copy nobody bought. Without further instructions, the database treats every statement on its own and saves it the moment it succeeds. That is called **autocommit**. (This panel, like psql and the sqlite3 shell, keeps running after an error, so you see every statement's outcome.)

## A transaction: all or nothing

A **transaction** groups statements into one unit. **BEGIN** starts it, **COMMIT** saves all its changes at once, and **ROLLBACK** throws them all away. In between, the changes exist only for you: no one else sees them until the COMMIT. Step through an order and pick how it ends:

<Lesson />

Until COMMIT, the two columns differ: you already see the new order and one copy in stock, everyone else still sees the old data. COMMIT makes all three changes visible together. There is no moment in which someone sees the order without its item. ROLLBACK leaves no trace at all. If the connection breaks or the server crashes before COMMIT, the database rolls the transaction back by itself. That is the guarantee: **all or nothing** (in the textbooks: _atomicity_, the A in ACID). Here is the whole order as one transaction:

<SqlPanel snippet={placeOrder.snippet} fresh continueOnError />

The last query joins the three tables: order 19 is there, with its item and the lower stock. ROLLBACK is the undo button. It even undoes a DELETE without a WHERE:

<SqlPanel snippet={rollback.snippet} fresh continueOnError />

Inside the transaction, the table is empty (0 items). After the ROLLBACK, all 26 items are back. A good habit before a risky change: BEGIN, run the change, check the result with a SELECT, and only then decide between COMMIT and ROLLBACK.

<TryThis>

- In the order panel, replace COMMIT with ROLLBACK. What does the last query return now?
- Remove the BEGIN line from the order panel and change the order's id in the second INSERT to 20. Which statements are saved, and which fails?
- In the lesson, stop after the UPDATE and compare the two columns. Which tables differ?

</TryThis>

**Dialect note:** all three dialects use autocommit until you start a transaction. PostgreSQL and SQLite start one with `BEGIN`, MySQL usually with `START TRANSACTION` (it understands BEGIN too; switch the dialect above to see the panels change). `COMMIT` and `ROLLBACK` are the same everywhere. In MySQL, CREATE, ALTER and DROP commit an open transaction by themselves, more on that in the next module.

**Takeaway:** without a transaction, every statement is saved on its own (**autocommit**), so a failure halfway leaves half a change behind. **BEGIN** starts a transaction; its changes stay private until **COMMIT** saves them all at once, and **ROLLBACK** throws them all away. Group every set of statements that only makes sense together.
