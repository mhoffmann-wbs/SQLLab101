// Chapter 13 missions: modelling. State goals (see types.ts); a goal about a table's design checks the
// database's own description of it (PostgreSQL: the catalog, SQLite: its pragmas), per dialect.
import type { Mission } from './types.ts';

const coAuthors: Mission = {
	id: 'modelling-co-authors',
	chapter: 'modelling',
	title: { en: 'Two authors, one book', de: 'Zwei Autoren, ein Buch' },
	story: {
		en: `A new edition of **Seven Bridges** (book 10) names a second author: Rui Costa (author 8) wrote half of it. The database can't say that. \`books.author_id\` holds exactly one author per book.

One book with many authors, one author with many books: that is a many-to-many relationship, and it needs a table of its own. Build it, move every existing author into it, and add the co-author. Leave \`books.author_id\` as it is for now, so no query breaks.`,
		de: `Eine neue Ausgabe von **Seven Bridges** (Buch 10) nennt einen zweiten Namen: Rui Costa (Zeile 8 in \`authors\`) hat die Hälfte geschrieben. Die Datenbank kann das nicht ausdrücken. \`books.author_id\` hält genau eine Person pro Buch.

Ein Buch mit vielen Urhebern, ein Urheber mit vielen Büchern: Das ist eine Viele-zu-viele-Beziehung, und sie braucht eine eigene Tabelle. Bau sie, übertrag jede vorhandene Zuordnung hinein und ergänz den zweiten Namen. Lass \`books.author_id\` vorerst, wie es ist, damit keine Abfrage kaputtgeht.`
	},
	goals: [
		{
			id: 'create',
			label: {
				en: 'Create the link table `book_authors` with `book_id` (a foreign key to `books.id`) and `author_id` (a foreign key to `authors.id`); the pair is its primary key',
				de: 'Leg die Verknüpfungstabelle `book_authors` an, mit `book_id` (Fremdschlüssel auf `books.id`) und `author_id` (Fremdschlüssel auf `authors.id`); das Paar ist ihr Primärschlüssel'
			},
			query: {
				sql: String.raw`SELECT
  (SELECT array_length(conkey, 1) FROM pg_constraint
    WHERE conrelid = 'book_authors'::regclass AND contype = 'p') AS key_columns,
  (SELECT COUNT(*) FROM pg_constraint
    WHERE conrelid = 'book_authors'::regclass AND contype = 'f' AND confrelid = 'books'::regclass) AS book_key,
  (SELECT COUNT(*) FROM pg_constraint
    WHERE conrelid = 'book_authors'::regclass AND contype = 'f' AND confrelid = 'authors'::regclass) AS author_key`,
				sqlite: String.raw`SELECT
  (SELECT COUNT(*) FROM pragma_table_info('book_authors')
    WHERE name IN ('book_id', 'author_id') AND pk > 0)
    * ((SELECT COUNT(*) FROM pragma_table_info('book_authors') WHERE pk > 0) = 2) AS key_columns,
  (SELECT COUNT(*) FROM pragma_foreign_key_list('book_authors')
    WHERE "table" = 'books' AND "from" = 'book_id') AS book_key,
  (SELECT COUNT(*) FROM pragma_foreign_key_list('book_authors')
    WHERE "table" = 'authors' AND "from" = 'author_id') AS author_key`
			},
			change: `CREATE TABLE book_authors (
  book_id INTEGER REFERENCES books (id),
  author_id INTEGER REFERENCES authors (id),
  PRIMARY KEY (book_id, author_id)
)`
		},
		{
			id: 'copy',
			label: {
				en: 'Copy every book’s author from `books.author_id` into `book_authors` (16 rows, one per book)',
				de: 'Übertrag die Person aus `books.author_id` für jedes Buch in `book_authors` (16 Zeilen, eine pro Buch)'
			},
			query:
				'SELECT book_id, author_id FROM book_authors WHERE book_id <> 10 ORDER BY book_id, author_id',
			change: 'INSERT INTO book_authors (book_id, author_id) SELECT id, author_id FROM books'
		},
		{
			id: 'co-author',
			label: {
				en: 'Book 10 has two authors: Ada Okafor (7), as before, and Rui Costa (8)',
				de: 'Buch 10 hat zwei Urheber: wie bisher Ada Okafor (7) und dazu Rui Costa (8)'
			},
			query: 'SELECT author_id FROM book_authors WHERE book_id = 10 ORDER BY author_id',
			change: 'INSERT INTO book_authors (book_id, author_id) VALUES (10, 8)'
		}
	],
	hints: [
		{
			en: 'A link table has one foreign key per side, and the pair is the key: `PRIMARY KEY (book_id, author_id)` on its own line after the columns.',
			de: 'Eine Verknüpfungstabelle hat einen Fremdschlüssel pro Seite, und das Paar ist der Schlüssel: `PRIMARY KEY (book_id, author_id)` in einer eigenen Zeile nach den Spalten.'
		},
		{
			en: 'You don’t have to type 16 rows: INSERT can take the rows of a query. `INSERT INTO book_authors (book_id, author_id) SELECT id, author_id FROM books`.',
			de: 'Du musst keine 16 Zeilen tippen: INSERT kann die Zeilen einer Abfrage übernehmen. `INSERT INTO book_authors (book_id, author_id) SELECT id, author_id FROM books`.'
		},
		{
			en: 'The second author is one more row: `(10, 8)`. Check the result with a join: `SELECT b.title, a.name FROM book_authors ba JOIN books b ON b.id = ba.book_id JOIN authors a ON a.id = ba.author_id`.',
			de: 'Der zweite Name ist eine Zeile mehr: `(10, 8)`. Prüf das Ergebnis mit einem Join: `SELECT b.title, a.name FROM book_authors ba JOIN books b ON b.id = ba.book_id JOIN authors a ON a.id = ba.author_id`.'
		}
	],
	success: {
		en: 'Seven Bridges now has two authors, and Rui Costa has a first book in the shop. A link table holds one row per pair, so any book can have any number of authors, and a join through it gives you every combination.',
		de: 'Seven Bridges hat jetzt zwei Urheber, und Rui Costa hat das erste Buch im Laden. Eine Verknüpfungstabelle hält eine Zeile pro Paar, also kann jedes Buch beliebig viele Urheber haben, und ein Join über sie liefert jede Kombination.'
	},
	start: 'SELECT id, title, author_id FROM books;'
};

const publishers: Mission = {
	id: 'modelling-publishers',
	chapter: 'modelling',
	title: { en: 'Publishers', de: 'Verlage' },
	story: {
		en: `The shop wants to know who published each book. A first idea was to add two columns to \`books\`: the publisher’s name and its country. Then the country would be repeated on every book of that publisher, and one typo would make two countries out of one.

Do it properly: a table \`publishers\` holds each publisher once, and \`books\` only points to it.`,
		de: `Der Laden möchte wissen, welcher Verlag welches Buch herausgebracht hat. Die erste Idee war, \`books\` zwei Spalten zu geben: den Namen des Verlags und sein Land. Dann stünde das Land bei jedem Buch dieses Verlags noch einmal, und ein Tippfehler machte aus einem Land zwei.

Mach es richtig: Eine Tabelle \`publishers\` hält jeden Verlag genau einmal, und \`books\` zeigt nur auf ihn.`
	},
	goals: [
		{
			id: 'publishers',
			label: {
				en: 'Create `publishers` (`id`, `name`, `country`) with three rows: 1 `Harbour Press` from `UK`, 2 `Lindenblatt` from `Germany`, 3 `North Star Books` from `USA`',
				de: 'Leg `publishers` an (`id`, `name`, `country`) mit drei Zeilen: 1 `Harbour Press` aus `UK`, 2 `Lindenblatt` aus `Germany`, 3 `North Star Books` aus `USA`'
			},
			query: 'SELECT id, name, country FROM publishers ORDER BY id',
			change: `CREATE TABLE publishers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL
);
INSERT INTO publishers (id, name, country) VALUES
  (1, 'Harbour Press', 'UK'),
  (2, 'Lindenblatt', 'Germany'),
  (3, 'North Star Books', 'USA')`
		},
		{
			id: 'column',
			label: {
				en: 'Give `books` a column `publisher_id` that is a foreign key to `publishers.id`',
				de: 'Gib `books` eine Spalte `publisher_id`, die ein Fremdschlüssel auf `publishers.id` ist'
			},
			query: {
				sql: String.raw`SELECT COUNT(*) AS publisher_key FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.conrelid = 'books'::regclass AND c.contype = 'f'
  AND c.confrelid = 'publishers'::regclass AND a.attname = 'publisher_id'`,
				sqlite: String.raw`SELECT COUNT(*) AS publisher_key FROM pragma_foreign_key_list('books')
WHERE "table" = 'publishers' AND "from" = 'publisher_id'`
			},
			change: 'ALTER TABLE books ADD COLUMN publisher_id INTEGER REFERENCES publishers (id)'
		},
		{
			id: 'assign',
			label: {
				en: 'Fiction (category 1) comes from publisher 1, Science (category 2) from publisher 3, Cooking (category 4) from publisher 2. Every other book stays without a publisher.',
				de: 'Fiction (Kategorie 1) kommt von Verlag 1, Science (Kategorie 2) von Verlag 3, Cooking (Kategorie 4) von Verlag 2. Jedes andere Buch bleibt ohne Verlag.'
			},
			query: 'SELECT id, publisher_id FROM books ORDER BY id',
			change: `UPDATE books SET publisher_id = 1 WHERE category_id = 1;
UPDATE books SET publisher_id = 3 WHERE category_id = 2;
UPDATE books SET publisher_id = 2 WHERE category_id = 4`
		}
	],
	hints: [
		{
			en: 'Create the table first, then fill it: `CREATE TABLE publishers (id INTEGER PRIMARY KEY, name TEXT, country TEXT)`, then one INSERT with three rows.',
			de: 'Leg zuerst die Tabelle an, dann füll sie: `CREATE TABLE publishers (id INTEGER PRIMARY KEY, name TEXT, country TEXT)`, danach ein INSERT mit drei Zeilen.'
		},
		{
			en: 'An existing table gets a new column with ALTER TABLE, and the reference can be part of it: `ALTER TABLE books ADD COLUMN publisher_id INTEGER REFERENCES publishers (id)`. Every book starts with NULL there.',
			de: 'Eine vorhandene Tabelle bekommt mit ALTER TABLE eine neue Spalte, und der Verweis kann gleich dazugehören: `ALTER TABLE books ADD COLUMN publisher_id INTEGER REFERENCES publishers (id)`. Jedes Buch hat dort zuerst NULL.'
		},
		{
			en: 'One UPDATE per publisher: `UPDATE books SET publisher_id = 1 WHERE category_id = 1`. Then see the result with a join: `SELECT b.title, p.name, p.country FROM books b LEFT JOIN publishers p ON p.id = b.publisher_id`.',
			de: 'Ein UPDATE pro Verlag: `UPDATE books SET publisher_id = 1 WHERE category_id = 1`. Dann sieh dir das Ergebnis mit einem Join an: `SELECT b.title, p.name, p.country FROM books b LEFT JOIN publishers p ON p.id = b.publisher_id`.'
		}
	],
	success: {
		en: 'Each publisher’s country is stored exactly once. If Lindenblatt moves to Austria, one UPDATE on one row changes it for every one of its books, and the join shows the new country everywhere.',
		de: 'Das Land jedes Verlags steht genau einmal in der Datenbank. Zieht Lindenblatt nach Österreich, ändert ein UPDATE auf eine Zeile es für jedes seiner Bücher, und der Join zeigt überall das neue Land.'
	},
	start: 'SELECT id, title, category_id FROM books;'
};

export default [coAuthors, publishers];
