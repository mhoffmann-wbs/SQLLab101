// Chapter 10 missions: window functions.
import type { Mission } from './types.ts';

const leaderboard: Mission = {
	id: 'window-functions-shelf-rankings',
	chapter: 'window-functions',
	title: { en: 'Shelf rankings', de: 'Regal-Ranglisten' },
	story: {
		en: `The owner wants little ranking cards on every shelf. Each card needs the rank of a book within its own shelf, so GROUP BY won't do: the books must stay visible, every single one of them.

First every book with a price, ranked by price within its category, the most expensive first. Then one bargain tip per shelf: the cheapest book of each category. And for the counter, a list of the customers ranked by how many orders they placed, without gaps in the ranks.`,
		de: `Die Inhaberin will an jedem Regal kleine Ranglisten-Kärtchen. Jedes Kärtchen braucht den Rang eines Buchs innerhalb seines eigenen Regals, GROUP BY reicht also nicht: Die Bücher müssen sichtbar bleiben, jedes einzelne.

Zuerst jedes Buch mit Preis, gerangt nach Preis innerhalb seiner Kategorie, das teuerste zuerst. Dann ein Schnäppchen-Tipp pro Regal: das günstigste Buch jeder Kategorie. Und für die Theke eine Liste der Kunden, gerangt nach der Zahl ihrer Bestellungen, ohne Lücken in den Rängen.`
	},
	goals: [
		{
			id: 'rank-in-category',
			label: {
				en: 'Show title, category_id, price and the rank by price (most expensive = 1, ties share a rank) within the category, for every book with a price',
				de: 'Zeig Titel, category_id, Preis und den Rang nach Preis (teuerstes = 1, Gleichstand teilt sich einen Rang) innerhalb der Kategorie, für jedes Buch mit Preis'
			},
			query:
				'SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) FROM books WHERE price IS NOT NULL'
		},
		{
			id: 'cheapest',
			label: {
				en: 'Show title, category_id and price of the cheapest book with a price in each category (books without a category count as one shelf)',
				de: 'Zeig Titel, category_id und Preis des günstigsten Buchs mit Preis in jeder Kategorie (Bücher ohne Kategorie zählen als ein Regal)'
			},
			query:
				'WITH r AS (SELECT title, category_id, price, ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY price, id) AS n FROM books WHERE price IS NOT NULL) SELECT title, category_id, price FROM r WHERE n = 1'
		},
		{
			id: 'customer-rank',
			label: {
				en: 'Show every customer_id that ordered, its number of orders, and its rank by that number (most = 1, no gaps after ties)',
				de: 'Zeig jede customer_id mit Bestellungen, ihre Anzahl an Bestellungen und ihren Rang danach (meiste = 1, keine Lücken nach Gleichstand)'
			},
			query:
				'SELECT customer_id, COUNT(*), DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) FROM orders GROUP BY customer_id'
		}
	],
	hints: [
		{
			en: '`RANK() OVER (PARTITION BY category_id ORDER BY price DESC)` starts counting again in every category. Filter the books without a price in WHERE: WHERE runs before the window function.',
			de: '`RANK() OVER (PARTITION BY category_id ORDER BY price DESC)` zählt in jeder Kategorie neu. Filtere die Bücher ohne Preis in WHERE: WHERE läuft vor der Fensterfunktion.'
		},
		{
			en: 'You can’t filter on a window function in WHERE. Number the books per category in a CTE (`ROW_NUMBER() … ORDER BY price, id`), then keep the rows with number 1.',
			de: 'Auf eine Fensterfunktion kannst du in WHERE nicht filtern. Nummeriere die Bücher pro Kategorie in einer CTE (`ROW_NUMBER() … ORDER BY price, id`) und behalte dann die Zeilen mit Nummer 1.'
		},
		{
			en: 'Window functions run after GROUP BY, so they can rank an aggregate: `DENSE_RANK() OVER (ORDER BY COUNT(*) DESC)` together with `GROUP BY customer_id`.',
			de: 'Fensterfunktionen laufen nach GROUP BY, sie können also ein Aggregat ranken: `DENSE_RANK() OVER (ORDER BY COUNT(*) DESC)` zusammen mit `GROUP BY customer_id`.'
		},
		{
			en: '`SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) FROM books WHERE price IS NOT NULL`, then `WITH r AS (SELECT title, category_id, price, ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY price, id) AS n FROM books WHERE price IS NOT NULL) SELECT title, category_id, price FROM r WHERE n = 1`, then `SELECT customer_id, COUNT(*), DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) FROM orders GROUP BY customer_id`.',
			de: '`SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) FROM books WHERE price IS NOT NULL`, dann `WITH r AS (SELECT title, category_id, price, ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY price, id) AS n FROM books WHERE price IS NOT NULL) SELECT title, category_id, price FROM r WHERE n = 1`, dann `SELECT customer_id, COUNT(*), DENSE_RANK() OVER (ORDER BY COUNT(*) DESC) FROM orders GROUP BY customer_id`.'
		}
	],
	success: {
		en: 'The ranking cards are printed. PARTITION BY made the ranks start over on every shelf, and a CTE let you filter on them.',
		de: 'Die Ranglisten-Kärtchen sind gedruckt. PARTITION BY hat die Ränge in jedem Regal neu beginnen lassen, und eine CTE hat dich darauf filtern lassen.'
	},
	start: 'SELECT title, category_id, price FROM books;'
};

const diary: Mission = {
	id: 'window-functions-order-diary',
	chapter: 'window-functions',
	title: { en: 'The order diary', de: 'Das Bestelltagebuch' },
	story: {
		en: `The shop wants to see its order history as a story over time: which order was a customer's first, second, third, when they last ordered before, and how the copies sold add up.

Each answer keeps every row and adds a column that looks at neighbouring rows, which is exactly what window functions are for.`,
		de: `Der Laden will seine Bestellhistorie als Geschichte über die Zeit sehen: Welche Bestellung war die erste, zweite, dritte eines Kunden, wann hat er davor zuletzt bestellt, und wie summieren sich die verkauften Exemplare.

Jede Antwort behält jede Zeile und ergänzt eine Spalte, die auf benachbarte Zeilen schaut, und genau dafür sind Fensterfunktionen da.`
	},
	goals: [
		{
			id: 'nth-order',
			label: {
				en: "Show every order's id and customer_id with its number in that customer's orders by date (1 = first order)",
				de: 'Zeig id und customer_id jeder Bestellung mit ihrer Nummer in den Bestellungen dieses Kunden nach Datum (1 = erste Bestellung)'
			},
			query:
				'SELECT id, customer_id, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_on) FROM orders'
		},
		{
			id: 'previous',
			label: {
				en: "Show every order's id, customer_id, date and the date of the same customer's previous order (NULL for the first)",
				de: 'Zeig id, customer_id und Datum jeder Bestellung und das Datum der vorigen Bestellung desselben Kunden (NULL bei der ersten)'
			},
			query:
				'SELECT id, customer_id, ordered_on, LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) FROM orders'
		},
		{
			id: 'copies',
			label: {
				en: 'Show order_id, book_id and the running total of quantity over all order items, sorted by order_id and then book_id',
				de: 'Zeig order_id, book_id und die laufende Summe von quantity über alle Bestellposten, sortiert nach order_id und dann book_id'
			},
			query:
				'SELECT order_id, book_id, SUM(quantity) OVER (ORDER BY order_id, book_id) FROM order_items'
		}
	],
	hints: [
		{
			en: '`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_on)` numbers each customer’s orders by date, starting at 1 for every customer.',
			de: '`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_on)` nummeriert die Bestellungen jedes Kunden nach Datum, für jeden Kunden ab 1.'
		},
		{
			en: '`LAG(ordered_on)` with the same OVER clause gives the date from the row before, within the same customer.',
			de: '`LAG(ordered_on)` mit derselben OVER-Klausel liefert das Datum aus der Zeile davor, innerhalb desselben Kunden.'
		},
		{
			en: 'A running total is `SUM(quantity) OVER (ORDER BY …)`. Sort completely by `order_id, book_id`, otherwise the items of one order would share the same total.',
			de: 'Eine laufende Summe ist `SUM(quantity) OVER (ORDER BY …)`. Sortiere vollständig nach `order_id, book_id`, sonst teilen sich die Posten einer Bestellung dieselbe Summe.'
		},
		{
			en: '`SELECT id, customer_id, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_on) FROM orders`, then `SELECT id, customer_id, ordered_on, LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) FROM orders`, then `SELECT order_id, book_id, SUM(quantity) OVER (ORDER BY order_id, book_id) FROM order_items`.',
			de: '`SELECT id, customer_id, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_on) FROM orders`, dann `SELECT id, customer_id, ordered_on, LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) FROM orders`, dann `SELECT order_id, book_id, SUM(quantity) OVER (ORDER BY order_id, book_id) FROM order_items`.'
		}
	],
	success: {
		en: 'The diary is written. Every row stayed, and each got a look at its neighbours: a number, the previous date and a running total.',
		de: 'Das Tagebuch ist geschrieben. Jede Zeile ist geblieben, und jede hat einen Blick auf ihre Nachbarn bekommen: eine Nummer, das vorige Datum und eine laufende Summe.'
	},
	start: 'SELECT id, customer_id, ordered_on FROM orders;'
};

export default [leaderboard, diary];
