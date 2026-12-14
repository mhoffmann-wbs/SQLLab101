<script>
	import Lesson from './Lesson.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './snippets.ts';
</script>

A real database rarely keeps everything in one big table. It splits the data into several small tables,
one per kind of thing: authors, books, customers, orders. The tables are then linked to each other.
That way an author's name is stored once, not repeated on every book.

Two kinds of columns make this work:

- A **primary key** (PK) makes every row unique. Usually it is a column called `id`: no two rows share a value,
  and it is never empty. If you know the key, you can point at exactly one row.
- A **foreign key** (FK) is a column that holds the primary key of a row in another table. It is a pointer:
  `books.author_id` stores the `id` of an author.

<Lesson />

In the diagram, each arrow starts at a foreign key and ends at the primary key it points to. Click
`authors`, then `books`, and watch which arrows light up. Look at the table of books: the book "The Silent
Shore" does not contain the name of its author, only the number `1`. To find the name, you follow the
pointer to the row with `id = 1` in `authors`. Let's do exactly that, by hand:

<SqlPanel snippet={examples.author} />

The answer is Mara Quill. Now the other direction: which books point at author 1?

<SqlPanel snippet={examples.booksOfAuthor} />

Two books, the ones with ids 1 and 4. We needed two separate queries here. In chapter 7 you will learn the
**JOIN**, which follows the pointer for you and gives you author and book in a single result.

<TryThis>

- Select `orders` in the diagram. Which column is its foreign key, and which table does it point to?
- Select `order_items`. It has two foreign keys and a primary key made of two columns. What do you think that
  says about what one row means?
- Look up author 4 with `WHERE id = 4`, then find the books of author 4.
- Author 8 (Rui Costa) has no books. Which query shows that? What does it return?

</TryThis>

Keys are not just labels: the database enforces them. Try to add a book whose `author_id` points to an author
who does not exist. The database refuses:

<SqlPanel snippet={examples.ghost} />

The same happens if you try to reuse a primary key that is already taken:

<SqlPanel snippet={examples.duplicate} />

This is why a foreign key can always be trusted: it never points at nothing. The same rule works in the other
direction, too: you cannot delete an author while books still point at them.

**Dialect note:** PostgreSQL, SQLite and MySQL all know primary and foreign keys, but the error messages are worded
differently ("violates foreign key constraint" in PostgreSQL, "FOREIGN KEY constraint failed" in SQLite). In SQLite
on its own, foreign key checking is switched off by default and has to be turned on per connection. In this app it
is already on.

**Takeaway:** a primary key identifies one row; a foreign key stores the primary key of a row in another table,
and that is how tables are linked.
