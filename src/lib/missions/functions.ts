// Chapter 5 missions: functions & expressions.
import type { Mission } from './types.ts';

const labels: Mission = {
	id: 'functions-shelf-labels',
	chapter: 'functions',
	title: { en: 'Shelf labels and price tags', de: 'Regalschilder und Preisschilder' },
	story: {
		en: `The shop is relabelling its shelves. The label printer is picky: titles must be in capital letters, every author needs a three-letter code, and the new price tags show the price with 19 % VAT.

Start with the titles in capital letters. Then give every author a code: the first three letters of the name, in capitals. Finally the price tags: every title with its price plus 19 %, rounded to 2 decimals.`,
		de: `Der Laden beschriftet seine Regale neu. Der Etikettendrucker ist wählerisch: Titel müssen in Großbuchstaben stehen, jede Autorin und jeder Autor braucht ein Kürzel aus drei Buchstaben, und die neuen Preisschilder zeigen den Preis mit 19 % Mehrwertsteuer.

Fang mit den Titeln in Großbuchstaben an. Gib dann jeder Autorin und jedem Autor ein Kürzel: die ersten drei Buchstaben des Namens, in Großbuchstaben. Zum Schluss die Preisschilder: jeder Titel mit seinem Preis plus 19 %, auf 2 Nachkommastellen gerundet.`
	},
	goals: [
		{
			id: 'upper',
			label: {
				en: 'Show every book title in capital letters',
				de: 'Zeig jeden Buchtitel in Großbuchstaben'
			},
			query: 'SELECT UPPER(title) FROM books'
		},
		{
			id: 'code',
			label: {
				en: 'Show the name of every author with a code: the first three letters in capitals',
				de: 'Zeig den Namen jeder Autorin und jedes Autors mit einem Kürzel: die ersten drei Buchstaben in Großbuchstaben'
			},
			query: 'SELECT name, UPPER(SUBSTR(name, 1, 3)) FROM authors'
		},
		{
			id: 'gross',
			label: {
				en: 'Show every title with its price plus 19 %, rounded to 2 decimals',
				de: 'Zeig jeden Titel mit seinem Preis plus 19 %, auf 2 Nachkommastellen gerundet'
			},
			query: 'SELECT title, ROUND(price * 1.19, 2) FROM books'
		}
	],
	hints: [
		{
			en: 'A function wraps a column: `UPPER(title)` gives the title in capitals.',
			de: 'Eine Funktion umschließt eine Spalte: `UPPER(title)` liefert den Titel in Großbuchstaben.'
		},
		{
			en: '`SUBSTR(name, 1, 3)` takes 3 characters from position 1. Put it inside `UPPER( … )`.',
			de: '`SUBSTR(name, 1, 3)` nimmt 3 Zeichen ab Position 1. Setz es in `UPPER( … )`.'
		},
		{
			en: 'Plus 19 % is `price * 1.19`. Wrap it in `ROUND( …, 2)`.',
			de: 'Plus 19 % ist `price * 1.19`. Setz es in `ROUND( …, 2)`.'
		},
		{
			en: '`SELECT UPPER(title) FROM books`, `SELECT name, UPPER(SUBSTR(name, 1, 3)) FROM authors` and `SELECT title, ROUND(price * 1.19, 2) FROM books`.',
			de: '`SELECT UPPER(title) FROM books`, `SELECT name, UPPER(SUBSTR(name, 1, 3)) FROM authors` und `SELECT title, ROUND(price * 1.19, 2) FROM books`.'
		}
	],
	success: {
		en: 'The labels are ready. If you switch the dialect, "Numbers in the Rain" shows 26.78 in PostgreSQL and 26.77 in SQLite: the exact price is 26.775, and the two calculate it differently.',
		de: 'Die Etiketten sind fertig. Wenn du den Dialekt umstellst, zeigt „Numbers in the Rain“ in PostgreSQL 26.78 und in SQLite 26.77: Der genaue Preis ist 26.775, und beide rechnen ihn unterschiedlich.'
	},
	start: 'SELECT title, price FROM books;'
};

const dispatch: Mission = {
	id: 'functions-dispatch-desk',
	chapter: 'functions',
	title: { en: 'The dispatch desk', de: 'Der Versandtisch' },
	story: {
		en: `The dispatch desk wants three things. Every order should show the date it is due: 7 days after it was placed. The owner wants to know how long each customer has been with the shop, counted in days up to 1 January 2025. And the shelves need a stock note for every book.

Date functions are spelled differently in each dialect, so look at the dialect switch in the header and write the version for the dialect you are in. For the stock note: no copies is 'sold out', fewer than 5 is 'low', everything else is 'ok'.`,
		de: `Der Versandtisch braucht drei Dinge. Jede Bestellung soll ihr Fälligkeitsdatum zeigen: 7 Tage nach der Bestellung. Die Inhaberin will wissen, wie lange jede Kundin und jeder Kunde schon dabei ist, in Tagen bis zum 1. Januar 2025. Und die Regale brauchen für jedes Buch einen Bestandshinweis.

Datumsfunktionen werden in jedem Dialekt anders geschrieben, schau also auf den Dialektschalter im Header und schreib die Version für deinen Dialekt. Für den Bestandshinweis: kein Exemplar ist 'sold out', weniger als 5 ist 'low', alles andere ist 'ok'.`
	},
	goals: [
		{
			id: 'due',
			label: {
				en: 'Show the id, the order date and the due date (7 days later) of every order',
				de: 'Zeig die id, das Bestelldatum und das Fälligkeitsdatum (7 Tage später) jeder Bestellung'
			},
			query: {
				sql: 'SELECT id, ordered_on, ordered_on + 7 FROM orders',
				sqlite: "SELECT id, ordered_on, date(ordered_on, '+7 days') FROM orders",
				mysql: 'SELECT id, ordered_on, DATE_ADD(ordered_on, INTERVAL 7 DAY) FROM orders',
				features: ['addDays']
			}
		},
		{
			id: 'days',
			label: {
				en: 'Show the name of every customer and the days between joined_on and 2025-01-01',
				de: 'Zeig den Namen jeder Person und die Tage zwischen joined_on und 2025-01-01'
			},
			query: {
				sql: "SELECT name, DATE '2025-01-01' - joined_on FROM customers",
				sqlite:
					"SELECT name, CAST(julianday('2025-01-01') - julianday(joined_on) AS INTEGER) FROM customers",
				mysql: "SELECT name, DATEDIFF('2025-01-01', joined_on) FROM customers",
				features: ['dateDiff']
			}
		},
		{
			id: 'stock-note',
			label: {
				en: "Show every title with a stock note: 'sold out' for 0, 'low' below 5, otherwise 'ok'",
				de: "Zeig jeden Titel mit einem Bestandshinweis: 'sold out' bei 0, 'low' unter 5, sonst 'ok'"
			},
			query:
				"SELECT title, CASE WHEN stock = 0 THEN 'sold out' WHEN stock < 5 THEN 'low' ELSE 'ok' END FROM books"
		}
	],
	hints: [
		{
			en: "PostgreSQL adds days to a date with `+`. In SQLite, `ordered_on + 7` gives 2031, so use `date(ordered_on, '+7 days')`. MySQL has `DATE_ADD(ordered_on, INTERVAL 7 DAY)`.",
			de: "PostgreSQL addiert Tage mit `+` zu einem Datum. In SQLite ergibt `ordered_on + 7` 2031, nimm dort `date(ordered_on, '+7 days')`. MySQL hat `DATE_ADD(ordered_on, INTERVAL 7 DAY)`."
		},
		{
			en: 'Days between: PostgreSQL subtracts the dates, MySQL uses `DATEDIFF(later, earlier)`, SQLite subtracts `julianday()` values (cast the result to INTEGER).',
			de: 'Tage dazwischen: PostgreSQL zieht die Daten voneinander ab, MySQL nutzt `DATEDIFF(später, früher)`, SQLite zieht `julianday()`-Werte ab (wandle das Ergebnis in INTEGER um).'
		},
		{
			en: 'Use `CASE WHEN stock = 0 THEN … WHEN stock < 5 THEN … ELSE … END`. The first TRUE condition wins, so check `stock = 0` first.',
			de: 'Nimm `CASE WHEN stock = 0 THEN … WHEN stock < 5 THEN … ELSE … END`. Die erste TRUE-Bedingung gewinnt, prüfe also `stock = 0` zuerst.'
		},
		{
			en: "PostgreSQL: `SELECT id, ordered_on, ordered_on + 7 FROM orders`, `SELECT name, DATE '2025-01-01' - joined_on FROM customers` and `SELECT title, CASE WHEN stock = 0 THEN 'sold out' WHEN stock < 5 THEN 'low' ELSE 'ok' END FROM books`.",
			de: "PostgreSQL: `SELECT id, ordered_on, ordered_on + 7 FROM orders`, `SELECT name, DATE '2025-01-01' - joined_on FROM customers` und `SELECT title, CASE WHEN stock = 0 THEN 'sold out' WHEN stock < 5 THEN 'low' ELSE 'ok' END FROM books`."
		}
	],
	success: {
		en: 'The desk is sorted. Jonas Weber joined on 2024-12-01 and is 31 days in. Dates are the part of SQL that changes most between dialects, so move a query to another dialect and check it again.',
		de: 'Der Versandtisch ist erledigt. Jonas Weber ist am 2024-12-01 beigetreten und seit 31 Tagen dabei. Datumswerte sind der Teil von SQL, der sich zwischen Dialekten am meisten ändert: Probiere eine Abfrage in einem anderen Dialekt aus und prüfe sie noch einmal.'
	},
	start: 'SELECT id, ordered_on FROM orders;'
};

export default [labels, dispatch];
