<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { atomic, forUpdate } from './panels.ts';
</script>

A shop's database is never used by one person alone. The website, the warehouse and the back office each have their own connection, a **session**, and they all work at the same time. Transactions keep them from tripping over each other: each session sees the data as if it were alone, as far as possible. This property is called **isolation** (the I in ACID). The panels on this site have only one session each, so the lesson below plays two sessions, A and B, step by step. Pick a scenario and step through it:

<Lesson />

**Not yet committed:** while A's transaction is open, B keeps seeing the old stock. B only sees A's change after the COMMIT. No dialect shows one session another's uncommitted changes. If A rolled back instead, B would never have known.

**Read, then write:** both sessions read a stock of 2, both decide to write 2 − 1 = 1. In PostgreSQL and MySQL, A's UPDATE locks the row, so B's UPDATE waits until A commits. Then it runs anyway and writes 1 again. Two copies are gone, the stock says 1: B's update has wiped out A's. This is the **lost update**, and BEGIN and COMMIT don't prevent it. SQLite is stricter: it lets only one session write at a time, so B's UPDATE fails with _database is locked_, and B has to roll back and start over.

**Let the database count:** if each session writes `stock = stock - 1` instead of a number it computed earlier, the database does the arithmetic at the moment of the change. B waits for A's lock and then subtracts 1 from the value A committed: the stock ends at 0, as it should. The rule: **change a value relative to what is stored, in one statement**, not by reading it first and writing a number back. A condition in the same statement even keeps the stock from going below zero:

<SqlPanel snippet={atomic.snippet} fresh continueOnError />

The first two sales change one row each. The third changes none: there is no copy left, and "0 rows changed" tells the shop to say "sold out". If you really have to read first and decide afterwards, lock the row while you read. `SELECT … FOR UPDATE` in PostgreSQL and MySQL makes every other session that wants to change the row wait until you commit:

<SqlPanel snippet={forUpdate.snippet} fresh continueOnError />

In SQLite the same panel starts with `BEGIN IMMEDIATE`, which takes the write lock for the whole database before the first read.

<TryThis>

- In the lesson, switch between PostgreSQL and SQLite in the scenario "Read, then write". At which step do the two dialects part ways?
- Run the first panel above, then change `stock > 0` to `stock > 1`. How many sales go through now, and what is the stock at the end?
- In the scenario "Not yet committed", what would B see after the last step if A had ended with ROLLBACK?

</TryThis>

**Dialect note:** PostgreSQL defaults to the isolation level **READ COMMITTED**: each statement sees what was committed before it started. MySQL (InnoDB) defaults to **REPEATABLE READ**: a transaction keeps seeing the data as it was at its first read, even after others commit. An UPDATE, though, always works on the latest committed row, so the lost update happens in both. You can ask for a stricter level with `BEGIN ISOLATION LEVEL SERIALIZABLE` (PostgreSQL) or `SET TRANSACTION ISOLATION LEVEL SERIALIZABLE` (MySQL); then the database refuses a transaction that would lose an update, and you retry it. SQLite always isolates completely, because only one session writes at a time; it has no FOR UPDATE.

**Takeaway:** sessions don't see each other's uncommitted changes (**isolation**). A session that wants to change a row another one has changed **waits** for that transaction to end (PostgreSQL, MySQL), or SQLite refuses it because one session is already writing. Reading a value and writing back a number computed from it can **lose an update**: let the database compute (`SET stock = stock - 1`) or lock the row first with **SELECT … FOR UPDATE**.
