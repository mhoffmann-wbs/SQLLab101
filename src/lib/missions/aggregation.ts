// Chapter 6 missions: aggregation.
import type { Mission } from './types.ts';

const figures: Mission = {
	id: 'aggregation-shop-figures',
	chapter: 'aggregation',
	title: { en: 'The shop in numbers', de: 'Der Laden in Zahlen' },
	story: {
		en: `The owner is preparing the yearly review and wants a few numbers, not long lists. A colleague already tried to count the books, but the query in the editor says 15, and the shelves hold 16.

First the overview of the shop: how many books there are, how many copies are in stock and the average price, rounded to two decimals. Then the orders: how many there are in each status. Finally the customers: how many live in each country, the country with the most customers first.`,
		de: `Die Inhaberin bereitet den Jahresrückblick vor und will ein paar Zahlen statt langer Listen. Eine Kollegin hat schon versucht, die Bücher zu zählen, aber die Abfrage im Editor sagt 15, und im Regal stehen 16.

Zuerst der Überblick über den Laden: wie viele Bücher es gibt, wie viele Exemplare auf Lager sind und der Durchschnittspreis, auf zwei Nachkommastellen gerundet. Dann die Bestellungen: wie viele es pro Status gibt. Zum Schluss die Kundschaft: wie viele in jedem Land wohnen, das Land mit den meisten Kunden zuerst.`
	},
	goals: [
		{
			id: 'overview',
			label: {
				en: 'Show the number of books, the number of copies in stock and the average price rounded to 2 decimals',
				de: 'Zeig die Anzahl der Bücher, die Anzahl der Exemplare auf Lager und den auf 2 Nachkommastellen gerundeten Durchschnittspreis'
			},
			query: 'SELECT COUNT(*), SUM(stock), ROUND(AVG(price), 2) FROM books'
		},
		{
			id: 'per-status',
			label: {
				en: 'Show every order status with the number of orders that have it',
				de: 'Zeig jeden Bestellstatus mit der Anzahl der Bestellungen, die ihn haben'
			},
			query: 'SELECT status, COUNT(*) FROM orders GROUP BY status'
		},
		{
			id: 'per-country',
			label: {
				en: 'Show every country with its number of customers, the country with the most customers first',
				de: 'Zeig jedes Land mit der Anzahl seiner Kunden, das Land mit den meisten Kunden zuerst'
			},
			query:
				'SELECT country, COUNT(*) FROM customers GROUP BY country ORDER BY COUNT(*) DESC, country'
		}
	],
	hints: [
		{
			en: '`COUNT(price)` skips the books without a price. `COUNT(*)` counts every row. For the average, wrap `AVG(price)` in `ROUND(…, 2)`.',
			de: '`COUNT(price)` überspringt die Bücher ohne Preis. `COUNT(*)` zählt jede Zeile. Für den Durchschnitt setzt du `AVG(price)` in `ROUND(…, 2)`.'
		},
		{
			en: 'One result row per status means `GROUP BY status`. Select the grouped column and `COUNT(*)`.',
			de: 'Eine Ergebniszeile pro Status heißt `GROUP BY status`. Wähle die gruppierte Spalte und `COUNT(*)` aus.'
		},
		{
			en: 'Group by `country` the same way, then sort the groups with `ORDER BY COUNT(*) DESC`. Add `, country` so that countries with the same count have a fixed order.',
			de: 'Gruppiere genauso nach `country` und sortiere die Gruppen dann mit `ORDER BY COUNT(*) DESC`. Ergänze `, country`, damit Länder mit gleicher Anzahl eine feste Reihenfolge haben.'
		},
		{
			en: '`SELECT COUNT(*), SUM(stock), ROUND(AVG(price), 2) FROM books`, then `SELECT status, COUNT(*) FROM orders GROUP BY status` and `SELECT country, COUNT(*) FROM customers GROUP BY country ORDER BY COUNT(*) DESC, country`.',
			de: '`SELECT COUNT(*), SUM(stock), ROUND(AVG(price), 2) FROM books`, dann `SELECT status, COUNT(*) FROM orders GROUP BY status` und `SELECT country, COUNT(*) FROM customers GROUP BY country ORDER BY COUNT(*) DESC, country`.'
		}
	],
	success: {
		en: 'The review has its numbers: 16 books, 103 copies, 18 orders and Germany as the biggest market. The average price is taken over the 15 books that have one, because `AVG` ignores NULL.',
		de: 'Der Rückblick hat seine Zahlen: 16 Bücher, 103 Exemplare, 18 Bestellungen und Deutschland als größter Markt. Der Durchschnittspreis ist über die 15 Bücher gebildet, die einen haben, denn `AVG` ignoriert NULL.'
	},
	start: 'SELECT COUNT(price) AS books FROM books;'
};

const restock: Mission = {
	id: 'aggregation-restock',
	chapter: 'aggregation',
	title: { en: 'Restock planning', de: 'Nachbestellung planen' },
	story: {
		en: `Before the next order from the publishers, the owner wants to know where to put the money. A colleague started a query for the authors with many books, but it lists every author, however few books they wrote.

Find the authors who have written at least three books. Then the categories that are well stocked: only books that are in stock count, and a category needs at least two of them. For each of those, show the number of books and the copies in stock. Finally the bestsellers: the three books that were sold most often, counting the quantity in the order items.`,
		de: `Vor der nächsten Bestellung bei den Verlagen will die Inhaberin wissen, wohin das Geld fließen soll. Eine Kollegin hat eine Abfrage für die Autoren mit vielen Büchern angefangen, aber sie listet jeden Autor auf, egal wie wenige Bücher er geschrieben hat.

Finde die Autoren, die mindestens drei Bücher geschrieben haben. Dann die gut bestückten Kategorien: Nur Bücher auf Lager zählen, und eine Kategorie braucht mindestens zwei davon. Zeig für jede die Anzahl der Bücher und die Exemplare auf Lager. Zum Schluss die Bestseller: die drei Bücher, die am häufigsten verkauft wurden, gezählt nach der Menge in den Bestellpositionen.`
	},
	goals: [
		{
			id: 'authors',
			label: {
				en: 'Show the author_id and the number of books of every author who has at least 3 books',
				de: 'Zeig die author_id und die Anzahl der Bücher jedes Autors mit mindestens 3 Büchern'
			},
			query: 'SELECT author_id, COUNT(*) FROM books GROUP BY author_id HAVING COUNT(*) >= 3'
		},
		{
			id: 'categories',
			label: {
				en: 'Show category_id, number of books and total stock of every category that has at least 2 books in stock (books with stock 0 do not count)',
				de: 'Zeig category_id, Anzahl der Bücher und Gesamtbestand jeder Kategorie mit mindestens 2 Büchern auf Lager (Bücher mit Bestand 0 zählen nicht)'
			},
			query:
				'SELECT category_id, COUNT(*), SUM(stock) FROM books WHERE stock > 0 GROUP BY category_id HAVING COUNT(*) >= 2'
		},
		{
			id: 'bestsellers',
			label: {
				en: 'Show book_id and total quantity sold of the 3 best-selling books, the best first',
				de: 'Zeig book_id und verkaufte Gesamtmenge der 3 meistverkauften Bücher, das beste zuerst'
			},
			query:
				'SELECT book_id, SUM(quantity) AS sold FROM order_items GROUP BY book_id ORDER BY sold DESC, book_id LIMIT 3'
		}
	],
	hints: [
		{
			en: "An aggregate like `COUNT(*)` can't be used in WHERE: there are no groups yet at that point. A condition on a group goes in `HAVING`, after `GROUP BY`.",
			de: 'Ein Aggregat wie `COUNT(*)` darf nicht in WHERE stehen: An der Stelle gibt es noch keine Gruppen. Eine Bedingung an eine Gruppe steht in `HAVING`, nach `GROUP BY`.'
		},
		{
			en: 'Single books are filtered with `WHERE stock > 0` before the grouping, whole groups with `HAVING COUNT(*) >= 2` after it. You can use both in one query.',
			de: 'Einzelne Bücher filterst du mit `WHERE stock > 0` vor dem Gruppieren, ganze Gruppen mit `HAVING COUNT(*) >= 2` danach. Du kannst beides in einer Abfrage benutzen.'
		},
		{
			en: 'In `order_items`, add up the `quantity` per `book_id`. Then `ORDER BY` that sum, biggest first, and `LIMIT 3`. Several books sell the same amount, so add `, book_id` as a tie-breaker.',
			de: 'Addiere in `order_items` die `quantity` pro `book_id`. Sortiere dann nach dieser Summe, die größte zuerst, und setze `LIMIT 3`. Mehrere Bücher verkaufen gleich viel, ergänze also `, book_id` als Tie-Breaker.'
		},
		{
			en: '`SELECT author_id, COUNT(*) FROM books GROUP BY author_id HAVING COUNT(*) >= 3`, then `… FROM books WHERE stock > 0 GROUP BY category_id HAVING COUNT(*) >= 2` and `SELECT book_id, SUM(quantity) AS sold FROM order_items GROUP BY book_id ORDER BY sold DESC, book_id LIMIT 3`.',
			de: '`SELECT author_id, COUNT(*) FROM books GROUP BY author_id HAVING COUNT(*) >= 3`, dann `… FROM books WHERE stock > 0 GROUP BY category_id HAVING COUNT(*) >= 2` und `SELECT book_id, SUM(quantity) AS sold FROM order_items GROUP BY book_id ORDER BY sold DESC, book_id LIMIT 3`.'
		}
	],
	success: {
		en: 'The shopping list is clear: book 12 sold four copies, and several others sold three. Each filter went where it belongs: the stock condition in WHERE, the group conditions in HAVING.',
		de: 'Die Einkaufsliste steht: Buch 12 hat vier Exemplare verkauft, mehrere andere drei. Jeder Filter saß dort, wo er hingehört: die Bestandsbedingung in WHERE, die Gruppenbedingungen in HAVING.'
	},
	start: 'SELECT author_id, COUNT(*) FROM books GROUP BY author_id;'
};

export default [figures, restock];
