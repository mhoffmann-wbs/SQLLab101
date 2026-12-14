// Chapter 12 missions: creating tables. Their goals are state goals (see types.ts). A goal about a
// table's design checks the database's own description of the table (PostgreSQL: the catalog,
// SQLite: its pragmas), so the check differs per dialect; each runs against its own reference.
// The checks count what matters (columns, keys, rules) and allow anything extra.
import type { Mission } from './types.ts';

const reviews: Mission = {
	id: 'creating-tables-reader-reviews',
	chapter: 'creating-tables',
	title: { en: 'Reader reviews', de: 'Leserbewertungen' },
	story: {
		en: `The shop wants readers to rate the books they bought: one to five stars and, if they like, a few words. There is no table for that yet.

Create a table \`reviews\`, put the first three reviews in it, and then add a column the shop forgot. The table should refuse what makes no sense: a review of a book that doesn't exist, or six stars.`,
		de: `Der Laden möchte, dass Leserinnen und Leser die gekauften Bücher bewerten: ein bis fünf Sterne und, wenn sie mögen, ein paar Worte. Dafür gibt es noch keine Tabelle.

Leg eine Tabelle \`reviews\` an, trag die ersten drei Bewertungen ein und ergänz danach eine Spalte, die der Laden vergessen hat. Die Tabelle soll ablehnen, was keinen Sinn ergibt: eine Bewertung für ein Buch, das es nicht gibt, oder sechs Sterne.`
	},
	goals: [
		{
			id: 'create',
			label: {
				en: 'Create `reviews` with the columns `id` (primary key), `book_id` (a foreign key to `books.id`), `rating` (a whole number with a CHECK that allows only 1 to 5) and `body` (text)',
				de: 'Leg `reviews` an mit den Spalten `id` (Primärschlüssel), `book_id` (Fremdschlüssel auf `books.id`), `rating` (eine ganze Zahl mit einem CHECK, der nur 1 bis 5 erlaubt) und `body` (Text)'
			},
			query: {
				sql: String.raw`SELECT
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_name = 'reviews' AND column_name IN ('id', 'book_id', 'rating', 'body')) AS columns,
  (SELECT COUNT(*) FROM pg_constraint WHERE conrelid = 'reviews'::regclass AND contype = 'p') AS primary_key,
  (SELECT COUNT(*) FROM pg_constraint
    WHERE conrelid = 'reviews'::regclass AND contype = 'f' AND confrelid = 'books'::regclass) AS foreign_key,
  (SELECT COUNT(*) FROM pg_constraint WHERE conrelid = 'reviews'::regclass AND contype = 'c') > 0 AS has_check`,
				sqlite: String.raw`SELECT
  (SELECT COUNT(*) FROM pragma_table_info('reviews')
    WHERE name IN ('id', 'book_id', 'rating', 'body')) AS columns,
  (SELECT COUNT(*) FROM pragma_table_info('reviews') WHERE name = 'id' AND pk > 0) AS primary_key,
  (SELECT COUNT(*) FROM pragma_foreign_key_list('reviews')
    WHERE "table" = 'books' AND "from" = 'book_id') AS foreign_key,
  (SELECT COUNT(*) FROM sqlite_master
    WHERE name = 'reviews' AND sql LIKE '%CHECK%') > 0 AS has_check`
			},
			change: `CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books (id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT
)`
		},
		{
			id: 'rows',
			label: {
				en: 'Add three reviews: id 1 for book 2 with 5 stars and the text `Clear and kind.`, id 2 for book 2 with 4 stars and no text, id 3 for book 11 with 5 stars and the text `Best on the shelf.`',
				de: 'Trag drei Bewertungen ein: id 1 für Buch 2 mit 5 Sternen und dem Text `Clear and kind.`, id 2 für Buch 2 mit 4 Sternen ohne Text, id 3 für Buch 11 mit 5 Sternen und dem Text `Best on the shelf.`'
			},
			query: 'SELECT id, book_id, rating, body FROM reviews',
			change: `INSERT INTO reviews (id, book_id, rating, body) VALUES
  (1, 2, 5, 'Clear and kind.'),
  (2, 2, 4, NULL),
  (3, 11, 5, 'Best on the shelf.')`
		},
		{
			id: 'helpful',
			label: {
				en: 'Add a column `helpful` to `reviews`: a whole number that is never NULL and starts at 0',
				de: 'Ergänz in `reviews` eine Spalte `helpful`: eine ganze Zahl, die nie NULL ist und bei 0 beginnt'
			},
			query: {
				sql: String.raw`SELECT COUNT(*) AS helpful FROM information_schema.columns
WHERE table_name = 'reviews' AND column_name = 'helpful'
  AND is_nullable = 'NO' AND column_default = '0'`,
				sqlite: String.raw`SELECT COUNT(*) AS helpful FROM pragma_table_info('reviews')
WHERE name = 'helpful' AND "notnull" = 1 AND dflt_value = '0'`
			},
			change: 'ALTER TABLE reviews ADD COLUMN helpful INTEGER NOT NULL DEFAULT 0'
		}
	],
	hints: [
		{
			en: 'A table is created with `CREATE TABLE reviews (…)`: one line per column, name then type, separated by commas. `id INTEGER PRIMARY KEY` is the first line.',
			de: 'Eine Tabelle legst du mit `CREATE TABLE reviews (…)` an: eine Zeile pro Spalte, erst der Name, dann der Typ, getrennt durch Kommas. `id INTEGER PRIMARY KEY` ist die erste Zeile.'
		},
		{
			en: 'The rules go after the type: `book_id INTEGER REFERENCES books (id)` and `rating INTEGER CHECK (rating BETWEEN 1 AND 5)`. If you need to start over, `DROP TABLE reviews` removes the table.',
			de: 'Die Regeln stehen hinter dem Typ: `book_id INTEGER REFERENCES books (id)` und `rating INTEGER CHECK (rating BETWEEN 1 AND 5)`. Wenn du neu anfangen willst, entfernt `DROP TABLE reviews` die Tabelle.'
		},
		{
			en: 'One INSERT can add several rows: `INSERT INTO reviews (id, book_id, rating, body) VALUES (1, 2, 5, …), (2, 2, 4, NULL), …`. Try a rating of 6 too: the CHECK refuses it.',
			de: 'Ein INSERT kann mehrere Zeilen hinzufügen: `INSERT INTO reviews (id, book_id, rating, body) VALUES (1, 2, 5, …), (2, 2, 4, NULL), …`. Probier auch eine Bewertung von 6: Der CHECK lehnt sie ab.'
		},
		{
			en: 'A new column on a table with rows needs a value for those rows: `ALTER TABLE reviews ADD COLUMN helpful INTEGER NOT NULL DEFAULT 0`.',
			de: 'Eine neue Spalte in einer Tabelle mit Zeilen braucht einen Wert für diese Zeilen: `ALTER TABLE reviews ADD COLUMN helpful INTEGER NOT NULL DEFAULT 0`.'
		}
	],
	success: {
		en: 'The shop can collect reviews now, and the table itself keeps out reviews of missing books and ratings outside 1 to 5. You never had to check that in a query: the rules are part of the table.',
		de: 'Der Laden kann jetzt Bewertungen sammeln, und die Tabelle selbst hält Bewertungen für fehlende Bücher und Werte außerhalb von 1 bis 5 fern. Das musstest du nie in einer Abfrage prüfen: Die Regeln gehören zur Tabelle.'
	},
	start: 'SELECT id, title FROM books;'
};

const wishlist: Mission = {
	id: 'creating-tables-wishlists',
	chapter: 'creating-tables',
	title: { en: 'Wishlists', de: 'Wunschlisten' },
	story: {
		en: `Customers can now keep a wishlist: the books they want, and since when. One customer can wish for many books, and one book can be on many lists, but the same book only once on the same list.

Build the table, fill in the first wishes, and then handle the first goodbye: Oliver Smith (customer 8) closed his account, and nothing of his should stay behind.`,
		de: `Kundinnen und Kunden können jetzt eine Wunschliste führen: die Bücher, die sie möchten, und seit wann. Eine Person kann sich viele Bücher wünschen und ein Buch auf vielen Listen stehen, aber dasselbe Buch nur einmal auf derselben Liste.

Bau die Tabelle, trag die ersten Wünsche ein und kümmere dich dann um den ersten Abschied: Oliver Smith (Kunde 8) hat sein Konto gelöscht, und nichts von ihm soll zurückbleiben.`
	},
	goals: [
		{
			id: 'create',
			label: {
				en: 'Create `wishlist` with `customer_id` (a foreign key to `customers.id` that deletes the wishes with the customer), `book_id` (a foreign key to `books.id`) and `added_on` (a date). The primary key is the pair `customer_id, book_id`.',
				de: 'Leg `wishlist` an mit `customer_id` (Fremdschlüssel auf `customers.id`, der die Wünsche mit dem Kunden löscht), `book_id` (Fremdschlüssel auf `books.id`) und `added_on` (ein Datum). Der Primärschlüssel ist das Paar `customer_id, book_id`.'
			},
			query: {
				sql: String.raw`SELECT
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_name = 'wishlist' AND column_name IN ('customer_id', 'book_id', 'added_on')) AS columns,
  (SELECT array_length(conkey, 1) FROM pg_constraint
    WHERE conrelid = 'wishlist'::regclass AND contype = 'p') AS key_columns,
  (SELECT COUNT(*) FROM pg_constraint
    WHERE conrelid = 'wishlist'::regclass AND contype = 'f' AND confrelid = 'customers'::regclass
      AND confdeltype = 'c') AS customer_cascade,
  (SELECT COUNT(*) FROM pg_constraint
    WHERE conrelid = 'wishlist'::regclass AND contype = 'f' AND confrelid = 'books'::regclass) AS book_key`,
				sqlite: String.raw`SELECT
  (SELECT COUNT(*) FROM pragma_table_info('wishlist')
    WHERE name IN ('customer_id', 'book_id', 'added_on')) AS columns,
  (SELECT COUNT(*) FROM pragma_table_info('wishlist')
    WHERE name IN ('customer_id', 'book_id') AND pk > 0)
    * ((SELECT COUNT(*) FROM pragma_table_info('wishlist') WHERE pk > 0) = 2) AS key_columns,
  (SELECT COUNT(*) FROM pragma_foreign_key_list('wishlist')
    WHERE "table" = 'customers' AND "from" = 'customer_id' AND on_delete = 'CASCADE') AS customer_cascade,
  (SELECT COUNT(*) FROM pragma_foreign_key_list('wishlist')
    WHERE "table" = 'books' AND "from" = 'book_id') AS book_key`
			},
			change: `CREATE TABLE wishlist (
  customer_id INTEGER REFERENCES customers (id) ON DELETE CASCADE,
  book_id INTEGER REFERENCES books (id),
  added_on DATE NOT NULL,
  PRIMARY KEY (customer_id, book_id)
)`
		},
		{
			id: 'wishes',
			label: {
				en: 'Add the wishes: customer 1 wants books 3 and 12 (both since `2024-10-01`), customer 5 wants book 7 (since `2024-11-15`), customer 8 wants books 2 and 14 (both since `2024-11-20`)',
				de: 'Trag die Wünsche ein: Kundin 1 möchte die Bücher 3 und 12 (beide seit `2024-10-01`), Kundin 5 Buch 7 (seit `2024-11-15`), Kunde 8 die Bücher 2 und 14 (beide seit `2024-11-20`)'
			},
			query:
				'SELECT customer_id, book_id, added_on FROM wishlist WHERE customer_id IN (1, 5) ORDER BY customer_id, book_id',
			change: `INSERT INTO wishlist (customer_id, book_id, added_on) VALUES
  (1, 3, '2024-10-01'),
  (1, 12, '2024-10-01'),
  (5, 7, '2024-11-15'),
  (8, 2, '2024-11-20'),
  (8, 14, '2024-11-20')`
		},
		{
			id: 'goodbye',
			label: {
				en: 'Delete customer 8, and with him every wish of his',
				de: 'Lösch Kunde 8 und mit ihm jeden seiner Wünsche'
			},
			query: String.raw`SELECT
  (SELECT COUNT(*) FROM customers WHERE id = 8) AS customer,
  (SELECT COUNT(*) FROM wishlist WHERE customer_id = 8) AS wishes`,
			change: 'DELETE FROM customers WHERE id = 8'
		}
	],
	hints: [
		{
			en: 'A primary key over two columns is written after the columns, as its own line: `PRIMARY KEY (customer_id, book_id)`. Then the same pair can’t appear twice.',
			de: 'Ein Primärschlüssel über zwei Spalten steht nach den Spalten in einer eigenen Zeile: `PRIMARY KEY (customer_id, book_id)`. Dann kann dasselbe Paar nicht zweimal vorkommen.'
		},
		{
			en: 'What happens to the wishes when their customer is deleted is part of the foreign key: `customer_id INTEGER REFERENCES customers (id) ON DELETE CASCADE`.',
			de: 'Was mit den Wünschen passiert, wenn ihr Kunde gelöscht wird, gehört zum Fremdschlüssel: `customer_id INTEGER REFERENCES customers (id) ON DELETE CASCADE`.'
		},
		{
			en: "A date is written as text in single quotes: `(1, 3, '2024-10-01')`. One INSERT can take all five rows.",
			de: "Ein Datum schreibst du als Text in einfachen Anführungszeichen: `(1, 3, '2024-10-01')`. Ein INSERT kann alle fünf Zeilen aufnehmen."
		},
		{
			en: 'With ON DELETE CASCADE, `DELETE FROM customers WHERE id = 8` takes his wishes along. Without it, the database refuses until you delete his wishes yourself first.',
			de: 'Mit ON DELETE CASCADE nimmt `DELETE FROM customers WHERE id = 8` seine Wünsche mit. Ohne lehnt die Datenbank ab, bis du seine Wünsche zuerst selbst löschst.'
		}
	],
	success: {
		en: 'Two keys made the wishlist work: the pair as primary key keeps every wish unique, and the foreign key with ON DELETE CASCADE cleaned up after the customer who left. One DELETE was enough.',
		de: 'Zwei Schlüssel lassen die Wunschliste funktionieren: Das Paar als Primärschlüssel hält jeden Wunsch eindeutig, und der Fremdschlüssel mit ON DELETE CASCADE hat nach dem Kunden aufgeräumt, der gegangen ist. Ein DELETE hat gereicht.'
	},
	start: 'SELECT id, name FROM customers;'
};

export default [reviews, wishlist];
