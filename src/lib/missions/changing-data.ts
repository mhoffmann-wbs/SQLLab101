// Chapter 11 missions: changing data. Their goals are state goals: each `query` checks your mission
// database after every run, against the same query after the reference changes (`change`). The checks
// of the UPDATE goals look only at the original books (id <= 16), so they don't wait for the new book.
import type { Mission } from './types.ts';

const delivery: Mission = {
	id: 'changing-data-delivery-day',
	chapter: 'changing-data',
	title: { en: 'Delivery day', de: 'Liefertag' },
	story: {
		en: `A van full of boxes is at the door. Among them is the first novel of an author the shop has never sold before, and fresh copies for every shelf that has run empty. The database still knows nothing about it.

Add the new author and her book, fill up the empty shelves, and put the new prices on the cooking books: the publisher raised them by 10 percent. Check your work with a SELECT after each change.`,
		de: `Ein Lieferwagen voller Kisten steht vor der Tür. Darin ist der erste Roman einer Autorin, die der Laden noch nie verkauft hat, und Nachschub für jedes Regal, das leer ist. Die Datenbank weiß davon noch nichts.

Trag die neue Autorin und ihr Buch ein, füll die leeren Regale auf und setz die neuen Preise für die Kochbücher: Der Verlag hat sie um 10 Prozent erhöht. Prüf deine Arbeit nach jeder Änderung mit einem SELECT.`
	},
	goals: [
		{
			id: 'author',
			label: {
				en: 'Add the author with id 9: name `Ines Duarte`, country `Portugal`, born in 1993',
				de: 'Trag die Autorin mit id 9 ein: Name `Ines Duarte`, Land `Portugal`, geboren 1993'
			},
			query: 'SELECT id, name, country, born_year FROM authors WHERE id = 9',
			change:
				"INSERT INTO authors (id, name, country, born_year) VALUES (9, 'Ines Duarte', 'Portugal', 1993)"
		},
		{
			id: 'book',
			label: {
				en: 'Add her book with id 17: `Harbour Lights`, category 1 (Fiction), published 2025, price 17.50, 10 copies in stock',
				de: 'Trag ihr Buch mit id 17 ein: `Harbour Lights`, Kategorie 1 (Fiction), erschienen 2025, Preis 17.50, 10 Exemplare auf Lager'
			},
			query:
				'SELECT id, title, author_id, category_id, published_year, price, stock FROM books WHERE id = 17',
			change:
				"INSERT INTO books (id, title, author_id, category_id, published_year, price, stock) VALUES (17, 'Harbour Lights', 9, 1, 2025, 17.50, 10)"
		},
		{
			id: 'restock',
			label: {
				en: 'Give every book with no copies in stock 5 copies (and leave the other books alone)',
				de: 'Gib jedem Buch ohne Exemplare auf Lager 5 Exemplare (und lass die anderen Bücher in Ruhe)'
			},
			query: 'SELECT id, stock FROM books WHERE id <= 16',
			change: 'UPDATE books SET stock = 5 WHERE stock = 0'
		},
		{
			id: 'cooking',
			label: {
				en: 'Raise the price of every book in category 4 (Cooking) by 10 percent',
				de: 'Erhöh den Preis jedes Buchs in Kategorie 4 (Cooking) um 10 Prozent'
			},
			query: 'SELECT id, ROUND(price, 2) FROM books WHERE id <= 16',
			change: 'UPDATE books SET price = price * 1.1 WHERE category_id = 4'
		}
	],
	hints: [
		{
			en: '`INSERT INTO authors (id, name, country, born_year) VALUES (…)` adds one row. Text goes in single quotes, numbers don’t.',
			de: '`INSERT INTO authors (id, name, country, born_year) VALUES (…)` fügt eine Zeile hinzu. Text steht in einfachen Anführungszeichen, Zahlen nicht.'
		},
		{
			en: 'The book needs the author first: `author_id` must point to an existing author, or the foreign key refuses the row. List all seven columns of `books` you fill.',
			de: 'Das Buch braucht zuerst die Autorin: `author_id` muss auf eine vorhandene Autorin zeigen, sonst lehnt der Fremdschlüssel die Zeile ab. Zähl alle sieben Spalten von `books` auf, die du füllst.'
		},
		{
			en: 'Before an UPDATE, run the SELECT with the same WHERE: `SELECT id, title, stock FROM books WHERE stock = 0`. Then `UPDATE books SET stock = 5 WHERE stock = 0`.',
			de: 'Führ vor einem UPDATE das SELECT mit demselben WHERE aus: `SELECT id, title, stock FROM books WHERE stock = 0`. Dann `UPDATE books SET stock = 5 WHERE stock = 0`.'
		},
		{
			en: 'A new value can use the old one: `SET price = price * 1.1`. Only the cooking books: `WHERE category_id = 4`. If something went wrong, “Restart mission” brings back the original data.',
			de: 'Ein neuer Wert darf den alten benutzen: `SET price = price * 1.1`. Nur die Kochbücher: `WHERE category_id = 4`. Wenn etwas schiefging, holt „Mission neu starten“ die ursprünglichen Daten zurück.'
		}
	],
	success: {
		en: 'The van is empty and the database knows everything that was in it. INSERT added rows, UPDATE changed exactly the rows its WHERE picked, and the new prices were computed from the old ones.',
		de: 'Der Lieferwagen ist leer, und die Datenbank weiß alles, was darin war. INSERT hat Zeilen hinzugefügt, UPDATE hat genau die Zeilen geändert, die sein WHERE ausgewählt hat, und die neuen Preise wurden aus den alten berechnet.'
	},
	start: 'SELECT * FROM authors;'
};

const cleaning: Mission = {
	id: 'changing-data-spring-cleaning',
	chapter: 'changing-data',
	title: { en: 'Spring cleaning', de: 'Frühjahrsputz' },
	story: {
		en: `The shop is tidying up its records. Cancelled orders should disappear completely, with their order lines. A book that was never ordered and never had a single copy in stock can go too. And one customer finally gave her email address and told the shop she moved.

Careful: other rows point to the rows you delete. The database will stop you if you take things away in the wrong order.`,
		de: `Der Laden räumt seine Daten auf. Stornierte Bestellungen sollen vollständig verschwinden, mit ihren Bestellpositionen. Ein Buch, das nie bestellt wurde und kein einziges Exemplar auf Lager hat, kann auch weg. Und eine Kundin hat endlich ihre E-Mail-Adresse genannt und erzählt, dass sie umgezogen ist.

Vorsicht: Andere Zeilen zeigen auf die Zeilen, die du löschst. Die Datenbank hält dich auf, wenn du in der falschen Reihenfolge löschst.`
	},
	goals: [
		{
			id: 'items',
			label: {
				en: 'Delete the order lines (`order_items`) of every cancelled order',
				de: 'Lösch die Bestellpositionen (`order_items`) jeder stornierten Bestellung'
			},
			query: 'SELECT order_id, book_id FROM order_items',
			change:
				"DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE status = 'cancelled')"
		},
		{
			id: 'orders',
			label: {
				en: 'Delete the cancelled orders themselves',
				de: 'Lösch die stornierten Bestellungen selbst'
			},
			query: 'SELECT id FROM orders',
			change: "DELETE FROM orders WHERE status = 'cancelled'"
		},
		{
			id: 'book',
			label: {
				en: 'Delete every book that was never ordered and has no copies in stock',
				de: 'Lösch jedes Buch, das nie bestellt wurde und keine Exemplare auf Lager hat'
			},
			query: 'SELECT id FROM books',
			change: 'DELETE FROM books WHERE stock = 0 AND id NOT IN (SELECT book_id FROM order_items)'
		},
		{
			id: 'customer',
			label: {
				en: 'Customer 3 (Sofia Rossi): set her email to `sofia.rossi@example.com` and her city to `Milan`',
				de: 'Kundin 3 (Sofia Rossi): Setz ihre E-Mail auf `sofia.rossi@example.com` und ihre Stadt auf `Milan`'
			},
			query: 'SELECT id, email, city FROM customers',
			change: "UPDATE customers SET email = 'sofia.rossi@example.com', city = 'Milan' WHERE id = 3"
		}
	],
	hints: [
		{
			en: "Find the rows first: `SELECT id FROM orders WHERE status = 'cancelled'`. The order lines of those orders: `WHERE order_id IN (SELECT id FROM orders WHERE status = 'cancelled')`.",
			de: "Such zuerst die Zeilen: `SELECT id FROM orders WHERE status = 'cancelled'`. Die Positionen dieser Bestellungen: `WHERE order_id IN (SELECT id FROM orders WHERE status = 'cancelled')`."
		},
		{
			en: 'If you delete a cancelled order while order lines still point to it, the foreign key stops you. Delete the order lines first, then the orders.',
			de: 'Löschst du eine stornierte Bestellung, während noch Positionen auf sie zeigen, hält dich der Fremdschlüssel auf. Lösch zuerst die Positionen, dann die Bestellungen.'
		},
		{
			en: '“Never ordered” means: its id is not among the `book_id`s of `order_items`. Combine `stock = 0` with `id NOT IN (SELECT book_id FROM order_items)`.',
			de: '„Nie bestellt“ heißt: Seine id kommt unter den `book_id`s von `order_items` nicht vor. Kombinier `stock = 0` mit `id NOT IN (SELECT book_id FROM order_items)`.'
		},
		{
			en: 'One UPDATE can set several columns: `SET email = …, city = …`. Without `WHERE id = 3` it would change every customer. “Restart mission” brings back the original data.',
			de: 'Ein UPDATE kann mehrere Spalten setzen: `SET email = …, city = …`. Ohne `WHERE id = 3` würde es jeden Kunden ändern. „Mission neu starten“ holt die ursprünglichen Daten zurück.'
		}
	],
	success: {
		en: 'The records are tidy. Foreign keys made you delete in the right order: first the rows that point somewhere, then the rows they point to.',
		de: 'Die Daten sind aufgeräumt. Die Fremdschlüssel haben dafür gesorgt, dass du in der richtigen Reihenfolge löschst: zuerst die Zeilen, die auf etwas zeigen, dann die Zeilen, auf die sie zeigen.'
	},
	start: "SELECT * FROM orders WHERE status = 'cancelled';"
};

export default [delivery, cleaning];
