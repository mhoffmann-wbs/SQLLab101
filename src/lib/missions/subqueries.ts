// Chapter 8 missions: subqueries & CTEs.
import type { Mission } from './types.ts';

const prices: Mission = {
	id: 'subqueries-price-review',
	chapter: 'subqueries',
	title: { en: 'The price review', de: 'Die Preisprüfung' },
	story: {
		en: `Once a year the owner reviews the prices. This time she wants answers that stay correct when prices change, so no numbers typed in by hand: let the database work out the average and the maximum itself.

First the books that cost more than the average book. Then the most expensive book. And finally, for a "popular in bulk" sign, the books that someone bought at least two copies of in one order.`,
		de: `Einmal im Jahr prüft die Inhaberin die Preise. Diesmal will sie Antworten, die auch dann noch stimmen, wenn sich die Preise ändern, also keine von Hand eingetippten Zahlen: Die Datenbank soll den Durchschnitt und das Maximum selbst ausrechnen.

Zuerst die Bücher, die mehr kosten als das durchschnittliche Buch. Dann das teuerste Buch. Und zum Schluss, für ein Schild „gern im Doppelpack gekauft“, die Bücher, von denen jemand in einer Bestellung mindestens zwei Exemplare gekauft hat.`
	},
	goals: [
		{
			id: 'above-average',
			label: {
				en: 'Show title and price of every book that costs more than the average price',
				de: 'Zeig Titel und Preis jedes Buchs, das mehr kostet als der Durchschnittspreis'
			},
			query: 'SELECT title, price FROM books WHERE price > (SELECT AVG(price) FROM books)'
		},
		{
			id: 'top-price',
			label: {
				en: 'Show title and price of the most expensive book',
				de: 'Zeig Titel und Preis des teuersten Buchs'
			},
			query: 'SELECT title, price FROM books WHERE price = (SELECT MAX(price) FROM books)'
		},
		{
			id: 'bulk',
			label: {
				en: 'Show the title of every book that was ordered with a quantity of at least 2',
				de: 'Zeig den Titel jedes Buchs, das mit einer Menge von mindestens 2 bestellt wurde'
			},
			query:
				'SELECT title FROM books WHERE id IN (SELECT book_id FROM order_items WHERE quantity >= 2)'
		}
	],
	hints: [
		{
			en: '`WHERE price > AVG(price)` is not allowed: aggregates don’t work in WHERE. Put a whole query in parentheses where the value should go: `(SELECT AVG(price) FROM books)`.',
			de: '`WHERE price > AVG(price)` ist nicht erlaubt: Aggregate funktionieren nicht in WHERE. Setz eine ganze Abfrage in Klammern dorthin, wo der Wert stehen soll: `(SELECT AVG(price) FROM books)`.'
		},
		{
			en: 'The most expensive book is the one whose price equals the maximum price. Careful with `ORDER BY price DESC LIMIT 1`: in PostgreSQL the book without a price sorts first.',
			de: 'Das teuerste Buch ist das, dessen Preis gleich dem Höchstpreis ist. Vorsicht mit `ORDER BY price DESC LIMIT 1`: In PostgreSQL sortiert sich das Buch ohne Preis nach vorn.'
		},
		{
			en: 'The quantities are in `order_items`, the titles in `books`. A subquery can produce the list of `book_id`s with `quantity >= 2`; then keep the books whose `id IN (…)` that list.',
			de: 'Die Mengen stehen in `order_items`, die Titel in `books`. Eine Unterabfrage kann die Liste der `book_id`s mit `quantity >= 2` liefern; dann behältst du die Bücher, deren `id IN (…)` dieser Liste ist.'
		},
		{
			en: '`SELECT title, price FROM books WHERE price > (SELECT AVG(price) FROM books)`, then `SELECT title, price FROM books WHERE price = (SELECT MAX(price) FROM books)`, then `SELECT title FROM books WHERE id IN (SELECT book_id FROM order_items WHERE quantity >= 2)`.',
			de: '`SELECT title, price FROM books WHERE price > (SELECT AVG(price) FROM books)`, dann `SELECT title, price FROM books WHERE price = (SELECT MAX(price) FROM books)`, dann `SELECT title FROM books WHERE id IN (SELECT book_id FROM order_items WHERE quantity >= 2)`.'
		}
	],
	success: {
		en: 'Done, and the answers will stay right when the prices change: the subqueries recompute the average and the maximum every time the query runs.',
		de: 'Fertig, und die Antworten bleiben richtig, wenn sich die Preise ändern: Die Unterabfragen rechnen Durchschnitt und Maximum bei jedem Lauf neu aus.'
	},
	start: 'SELECT title, price FROM books;'
};

const regulars: Mission = {
	id: 'subqueries-regulars',
	chapter: 'subqueries',
	title: { en: 'The regulars', de: 'Die Stammkundschaft' },
	story: {
		en: `The shop wants to look after its customers better. Three lists are on the owner's desk, and each one needs a look into the orders for every single customer.

First the customers who are still waiting for a pending order, so someone can call them. Then every customer with their number of orders, including those who have never ordered. And finally the big spenders: customers who have spent more than 50 in total. That last one is easiest in two steps, so give the first step a name with WITH.`,
		de: `Der Laden will sich besser um seine Kundschaft kümmern. Drei Listen liegen auf dem Schreibtisch der Inhaberin, und für jede muss man für jeden einzelnen Kunden in die Bestellungen schauen.

Zuerst die Kunden, die noch auf eine offene (pending) Bestellung warten, damit sie jemand anruft. Dann jeder Kunde mit seiner Anzahl an Bestellungen, auch die, die nie bestellt haben. Und zum Schluss die Großkunden: Kunden, die insgesamt mehr als 50 ausgegeben haben. Das Letzte geht am leichtesten in zwei Schritten, also gib dem ersten Schritt mit WITH einen Namen.`
	},
	goals: [
		{
			id: 'pending',
			label: {
				en: "Show the name of every customer who has an order with status 'pending'",
				de: "Zeig den Namen jedes Kunden, der eine Bestellung mit Status 'pending' hat"
			},
			query:
				"SELECT c.name FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.status = 'pending')"
		},
		{
			id: 'order-count',
			label: {
				en: 'Show every customer’s name with their number of orders, 0 included',
				de: 'Zeig den Namen jedes Kunden mit seiner Anzahl an Bestellungen, auch 0'
			},
			query:
				'SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) FROM customers c'
		},
		{
			id: 'big-spenders',
			label: {
				en: 'Show name and total spent (quantity × unit price over all their orders) of every customer who spent more than 50',
				de: 'Zeig Name und Gesamtausgaben (Menge × Stückpreis über alle Bestellungen) jedes Kunden, der mehr als 50 ausgegeben hat'
			},
			query:
				'WITH totals AS (SELECT o.customer_id, SUM(oi.quantity * oi.unit_price) AS total FROM orders o JOIN order_items oi ON oi.order_id = o.id GROUP BY o.customer_id) SELECT c.name, t.total FROM customers c JOIN totals t ON t.customer_id = c.id WHERE t.total > 50'
		}
	],
	hints: [
		{
			en: '`EXISTS (SELECT 1 FROM orders o WHERE …)` is TRUE when the subquery finds at least one row. Inside, compare with the outer customer: `o.customer_id = c.id`.',
			de: '`EXISTS (SELECT 1 FROM orders o WHERE …)` ist TRUE, wenn die Unterabfrage mindestens eine Zeile findet. Vergleiche darin mit dem äußeren Kunden: `o.customer_id = c.id`.'
		},
		{
			en: 'A subquery in SELECT runs for every customer: `(SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id)`. For a customer without orders it counts 0.',
			de: 'Eine Unterabfrage in SELECT läuft für jeden Kunden: `(SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id)`. Für einen Kunden ohne Bestellungen zählt sie 0.'
		},
		{
			en: 'Step 1: `WITH totals AS (…)` sums `quantity * unit_price` per `customer_id` (join `orders` to `order_items` and group). Step 2: join `customers` to `totals` and keep `total > 50`.',
			de: 'Schritt 1: `WITH totals AS (…)` summiert `quantity * unit_price` pro `customer_id` (verbinde `orders` mit `order_items` und gruppiere). Schritt 2: verbinde `customers` mit `totals` und behalte `total > 50`.'
		},
		{
			en: "`SELECT c.name FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.status = 'pending')`, then `SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) FROM customers c`, then `WITH totals AS (SELECT o.customer_id, SUM(oi.quantity * oi.unit_price) AS total FROM orders o JOIN order_items oi ON oi.order_id = o.id GROUP BY o.customer_id) SELECT c.name, t.total FROM customers c JOIN totals t ON t.customer_id = c.id WHERE t.total > 50`.",
			de: "`SELECT c.name FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.status = 'pending')`, dann `SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) FROM customers c`, dann `WITH totals AS (SELECT o.customer_id, SUM(oi.quantity * oi.unit_price) AS total FROM orders o JOIN order_items oi ON oi.order_id = o.id GROUP BY o.customer_id) SELECT c.name, t.total FROM customers c JOIN totals t ON t.customer_id = c.id WHERE t.total > 50`."
		}
	],
	success: {
		en: 'Three lists, three kinds of subquery: EXISTS for "is there one?", a correlated subquery for a value per customer, and a named step with WITH.',
		de: 'Drei Listen, drei Arten von Unterabfrage: EXISTS für „gibt es eine?“, eine korrelierte Unterabfrage für einen Wert pro Kunde und ein benannter Schritt mit WITH.'
	},
	start: 'SELECT id, name FROM customers;'
};

export default [prices, regulars];
