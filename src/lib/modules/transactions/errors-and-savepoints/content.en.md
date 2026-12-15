<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { errorInside, savepoint, ddl } from './panels.ts';
</script>

A transaction promises all or nothing. But what if one of its statements fails, say because it breaks a key? Here someone adds Bread and Time (book 7) to order 18 and takes a copy from stock. Order 18 already contains book 7, so the second statement breaks the primary key of `order_items`. Step through it, then switch the dialect at the top between PostgreSQL and SQLite:

<Lesson />

The dialects disagree. **PostgreSQL** treats a failed statement as a failed transaction: it refuses everything that follows ("current transaction is aborted"), and the COMMIT at the end only rolls back. Nothing is saved, not even the UPDATE that worked. **SQLite** and **MySQL** undo only the failed statement and keep the transaction open: the UPDATE stays, and COMMIT saves it. Run it yourself in both dialects:

<SqlPanel snippet={errorInside.snippet} fresh continueOnError />

Neither way is wrong; they put the decision in different places. PostgreSQL decides for you: a transaction with an error never gets saved. In SQLite and MySQL _you_ decide: check for errors and end with ROLLBACK if the rest shouldn't be saved without the failed part. A program that talks to the database does exactly that: it sends ROLLBACK as soon as a statement inside a transaction fails.

## Savepoints: undo part of a transaction

Sometimes you want to keep what worked and try something else. A **savepoint** marks a point inside a transaction. **ROLLBACK TO SAVEPOINT** undoes everything after the mark and keeps the transaction open, with everything before it. In PostgreSQL it also clears the failed state. Here the duplicate item is replaced by a second copy in the existing item:

<SqlPanel snippet={savepoint.snippet} fresh continueOnError />

The same in both dialects: the INSERT fails, `ROLLBACK TO SAVEPOINT before_item` goes back to the mark (the engines report it as ROLLBACK), the UPDATE raises the quantity to 2, and COMMIT saves the stock change and the new quantity together. The UPDATE of the stock before the savepoint was never lost.

## CREATE TABLE inside a transaction

Transactions are not only for changing rows. In PostgreSQL and SQLite, creating or dropping a table is part of the transaction too:

<SqlPanel snippet={ddl.snippet} fresh continueOnError />

After the ROLLBACK, `gift_cards` doesn't exist: the table and its row are gone together. That is handy when you change a database's structure in several steps: if one step fails, ROLLBACK puts everything back.

<TryThis>

- In the first panel, add `ROLLBACK;` in PostgreSQL right after the INSERT that fails, and `BEGIN;` after it. Now the SELECT works again. Which stock does it show?
- In the savepoint panel, remove the line `ROLLBACK TO SAVEPOINT before_item;` and run it in PostgreSQL and in SQLite. What happens to the UPDATE of the quantity?
- Release a savepoint you no longer need with `RELEASE SAVEPOINT before_item;`. Add it after the UPDATE of the quantity. Does anything change?

</TryThis>

**Dialect note:** after an error inside a transaction, PostgreSQL only accepts ROLLBACK (or ROLLBACK TO SAVEPOINT); SQLite and MySQL undo just the failed statement. Savepoints work the same in all three. In PostgreSQL a SAVEPOINT needs an open transaction; in SQLite a SAVEPOINT outside one starts a transaction. MySQL can't roll back CREATE, ALTER or DROP: each of them first commits the open transaction, so in MySQL `gift_cards` would still exist after the ROLLBACK. (MySQL can't run here; its panels run on PostgreSQL, which is why you see PostgreSQL's behaviour.) PostgreSQL only warns about a COMMIT without a transaction, SQLite refuses it with an error.

**Takeaway:** when a statement inside a transaction fails, **PostgreSQL** fails the whole transaction (only ROLLBACK helps), while **SQLite** and **MySQL** undo just that statement and let you decide. **SAVEPOINT** marks a point inside a transaction, and **ROLLBACK TO SAVEPOINT** undoes only what came after it. In PostgreSQL and SQLite, even CREATE TABLE can be rolled back; in MySQL it can't.
