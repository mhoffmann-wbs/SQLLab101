// Chapter 7 missions: JOINs.
import type { Mission } from './types.ts';

const catalogue: Mission = {
	id: 'joins-shelf-check',
	chapter: 'joins',
	title: { en: 'The shelf check', de: 'Die Regalkontrolle' },
	story: {
		en: `The shop is preparing the printed catalogue, and the owner wants to check it against the shelves. The books table only knows the number of each author and category, so you will have to follow those numbers.

First the catalogue itself: every book with the name of its author. Then the owner wants to know which authors have no book in the shop at all. And finally a count per category, including the shelves that are still empty.`,
		de: `Der Laden bereitet den gedruckten Katalog vor, und die Inhaberin will ihn mit den Regalen abgleichen. Die Tabelle books kennt nur die Nummer von Autor und Kategorie, also musst du diesen Nummern folgen.

Zuerst der Katalog selbst: jedes Buch mit dem Namen seiner Autorin oder seines Autors. Dann will die Inhaberin wissen, welche Autoren überhaupt kein Buch im Laden haben. Und zum Schluss eine Zählung pro Kategorie, auch für die Regale, die noch leer sind.`
	},
	goals: [
		{
			id: 'catalogue',
			label: {
				en: 'Show the title of every book together with the name of its author',
				de: 'Zeig den Titel jedes Buchs zusammen mit dem Namen seines Autors'
			},
			query: 'SELECT b.title, a.name FROM books b JOIN authors a ON a.id = b.author_id'
		},
		{
			id: 'no-books',
			label: {
				en: 'Show the name of every author who has no book in the shop',
				de: 'Zeig den Namen jedes Autors, der kein Buch im Laden hat'
			},
			query:
				'SELECT a.name FROM authors a LEFT JOIN books b ON b.author_id = a.id WHERE b.id IS NULL'
		},
		{
			id: 'per-category',
			label: {
				en: 'Show every category with its number of books, including the category with 0 books',
				de: 'Zeig jede Kategorie mit ihrer Anzahl an Büchern, auch die Kategorie mit 0 Büchern'
			},
			query:
				'SELECT c.name, COUNT(b.id) FROM categories c LEFT JOIN books b ON b.category_id = c.id GROUP BY c.id, c.name'
		}
	],
	hints: [
		{
			en: '`books.author_id` points to `authors.id`. A `JOIN … ON` pairs each book with the author whose id matches.',
			de: '`books.author_id` zeigt auf `authors.id`. Ein `JOIN … ON` paart jedes Buch mit dem Autor, dessen id passt.'
		},
		{
			en: 'A plain `JOIN` drops rows without a partner. To keep every author, start from `authors` and use `LEFT JOIN books`. The authors without a book are the ones where a column of `books` is NULL.',
			de: 'Ein einfaches `JOIN` wirft Zeilen ohne Partner weg. Um jeden Autor zu behalten, starte bei `authors` und nimm `LEFT JOIN books`. Die Autoren ohne Buch sind die, bei denen eine Spalte von `books` NULL ist.'
		},
		{
			en: 'For the count, start from `categories` with a `LEFT JOIN books`, add `GROUP BY c.id, c.name` and count `b.id`, not `*`: `COUNT(*)` would count the empty category as 1.',
			de: 'Für die Zählung startest du bei `categories` mit einem `LEFT JOIN books`, ergänzt `GROUP BY c.id, c.name` und zählst `b.id`, nicht `*`: `COUNT(*)` würde die leere Kategorie als 1 zählen.'
		},
		{
			en: '`SELECT b.title, a.name FROM books b JOIN authors a ON a.id = b.author_id`, then `SELECT a.name FROM authors a LEFT JOIN books b ON b.author_id = a.id WHERE b.id IS NULL`, then `SELECT c.name, COUNT(b.id) FROM categories c LEFT JOIN books b ON b.category_id = c.id GROUP BY c.id, c.name`.',
			de: '`SELECT b.title, a.name FROM books b JOIN authors a ON a.id = b.author_id`, dann `SELECT a.name FROM authors a LEFT JOIN books b ON b.author_id = a.id WHERE b.id IS NULL`, dann `SELECT c.name, COUNT(b.id) FROM categories c LEFT JOIN books b ON b.category_id = c.id GROUP BY c.id, c.name`.'
		}
	],
	success: {
		en: 'The catalogue is checked. Rui Costa has no book yet, and the Poetry shelf is empty: both only show up with a `LEFT JOIN`.',
		de: 'Der Katalog ist geprüft. Rui Costa hat noch kein Buch, und das Regal Poetry ist leer: beides zeigt nur ein `LEFT JOIN`.'
	},
	start: 'SELECT title, author_id FROM books;'
};

const orders: Mission = {
	id: 'joins-who-ordered-what',
	chapter: 'joins',
	title: { en: 'Who ordered what?', de: 'Wer hat was bestellt?' },
	story: {
		en: `The owner wants to understand the order history. An order does not contain titles, only items, and the items point to the books, so you will have to chain several joins.

First, a thank-you card for Emma Schulz: which books has she ordered? Then a list of customers who have never ordered anything, for a reminder mail. And finally the books nobody has ever ordered, which are candidates for the clearance table.`,
		de: `Die Inhaberin will die Bestellhistorie verstehen. Eine Bestellung enthält keine Titel, nur Posten, und die Posten zeigen auf die Bücher, also musst du mehrere Joins verketten.

Zuerst eine Dankeskarte für Emma Schulz: Welche Bücher hat sie bestellt? Dann eine Liste der Kunden, die noch nie etwas bestellt haben, für eine Erinnerungsmail. Und zum Schluss die Bücher, die noch nie jemand bestellt hat und die für den Ramschtisch infrage kommen.`
	},
	goals: [
		{
			id: 'emma',
			label: {
				en: 'Show the title of every book Emma Schulz has ordered, each only once',
				de: 'Zeig den Titel jedes Buchs, das Emma Schulz bestellt hat, jeden nur einmal'
			},
			query:
				"SELECT DISTINCT b.title FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id JOIN books b ON b.id = oi.book_id WHERE c.name = 'Emma Schulz'"
		},
		{
			id: 'never-ordered-by',
			label: {
				en: 'Show the name of every customer who has never placed an order',
				de: 'Zeig den Namen jedes Kunden, der noch nie bestellt hat'
			},
			query:
				'SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL'
		},
		{
			id: 'never-ordered',
			label: {
				en: 'Show the title of every book that has never been ordered',
				de: 'Zeig den Titel jedes Buchs, das noch nie bestellt wurde'
			},
			query:
				'SELECT b.title FROM books b LEFT JOIN order_items oi ON oi.book_id = b.id WHERE oi.order_id IS NULL'
		}
	],
	hints: [
		{
			en: 'The path is `customers` → `orders` → `order_items` → `books`. Each `JOIN` follows one foreign key, so you need three of them.',
			de: 'Der Weg ist `customers` → `orders` → `order_items` → `books`. Jeder `JOIN` folgt einem Fremdschlüssel, du brauchst also drei.'
		},
		{
			en: 'An order with several books gives several rows, and the same book can be in several orders. `SELECT DISTINCT` removes the repeats.',
			de: 'Eine Bestellung mit mehreren Büchern ergibt mehrere Zeilen, und dasselbe Buch kann in mehreren Bestellungen stecken. `SELECT DISTINCT` entfernt die Wiederholungen.'
		},
		{
			en: 'For the lonely rows, keep the table you ask about on the left of a `LEFT JOIN`, and filter the key of the right table with `IS NULL`.',
			de: 'Für die einsamen Zeilen setzt du die Tabelle, nach der du fragst, links in einen `LEFT JOIN` und filterst den Schlüssel der rechten Tabelle mit `IS NULL`.'
		},
		{
			en: "`SELECT DISTINCT b.title FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id JOIN books b ON b.id = oi.book_id WHERE c.name = 'Emma Schulz'`, then `… customers c LEFT JOIN orders o … WHERE o.id IS NULL` and `… books b LEFT JOIN order_items oi ON oi.book_id = b.id WHERE oi.order_id IS NULL`.",
			de: "`SELECT DISTINCT b.title FROM customers c JOIN orders o ON o.customer_id = c.id JOIN order_items oi ON oi.order_id = o.id JOIN books b ON b.id = oi.book_id WHERE c.name = 'Emma Schulz'`, dann `… customers c LEFT JOIN orders o … WHERE o.id IS NULL` und `… books b LEFT JOIN order_items oi ON oi.book_id = b.id WHERE oi.order_id IS NULL`."
		}
	],
	success: {
		en: 'Done. Oliver Smith and Jonas Weber get the reminder mail, and "The Long Winter Market" and "The Weather Book" go on the clearance table.',
		de: 'Geschafft. Oliver Smith und Jonas Weber bekommen die Erinnerungsmail, und „The Long Winter Market“ und „The Weather Book“ kommen auf den Ramschtisch.'
	},
	start:
		"SELECT o.id, o.ordered_on FROM orders o JOIN customers c ON c.id = o.customer_id WHERE c.name = 'Emma Schulz';"
};

export default [catalogue, orders];
