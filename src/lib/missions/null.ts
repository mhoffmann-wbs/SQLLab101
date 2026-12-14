// Chapter 4 missions: NULL.
import type { Mission } from './types.ts';

const gaps: Mission = {
	id: 'null-customer-gaps',
	chapter: 'null',
	title: { en: 'Gaps in the customer file', de: 'Lücken in der Kundendatei' },
	story: {
		en: `Customer service wants to fill the gaps in the customer file before the next newsletter. A colleague already tried to find the customers without an email, but the query in the editor returns nothing, even though she knows at least one is missing.

Find the customers without an email, then the customers without a city (with their country, so someone can call and ask). Finally, the newsletter for everyone outside Berlin: list every customer who doesn't live in Berlin, including the ones whose city you don't know yet.`,
		de: `Der Kundenservice will vor dem nächsten Newsletter die Lücken in der Kundendatei füllen. Eine Kollegin hat schon versucht, die Kundschaft ohne E-Mail zu finden, aber die Abfrage im Editor liefert nichts, obwohl sie weiß, dass mindestens eine fehlt.

Finde die Kundschaft ohne E-Mail, dann die ohne Stadt (mit ihrem Land, damit jemand anrufen und nachfragen kann). Zum Schluss der Newsletter für alle außerhalb Berlins: Liste jeden Kunden und jede Kundin auf, die nicht in Berlin wohnen, auch die, deren Stadt du noch nicht kennst.`
	},
	goals: [
		{
			id: 'no-email',
			label: {
				en: 'Show the name of every customer without an email',
				de: 'Zeig den Namen jeder Person ohne E-Mail'
			},
			query: 'SELECT name FROM customers WHERE email IS NULL'
		},
		{
			id: 'no-city',
			label: {
				en: 'Show name and country of every customer without a city',
				de: 'Zeig Name und Land jeder Person ohne Stadt'
			},
			query: 'SELECT name, country FROM customers WHERE city IS NULL'
		},
		{
			id: 'not-berlin',
			label: {
				en: "Show the name of every customer who doesn't live in Berlin, including those without a city",
				de: 'Zeig den Namen jeder Person, die nicht in Berlin wohnt, auch die ohne Stadt'
			},
			query: "SELECT name FROM customers WHERE city <> 'Berlin' OR city IS NULL"
		}
	],
	hints: [
		{
			en: '`email = NULL` compares with an unknown value, so the answer is unknown for every row. SQL has a special test for missing values.',
			de: '`email = NULL` vergleicht mit einem unbekannten Wert, also ist die Antwort für jede Zeile unbekannt. SQL hat einen eigenen Test für fehlende Werte.'
		},
		{
			en: 'Write `IS NULL` instead of `= NULL`.',
			de: 'Schreibe `IS NULL` statt `= NULL`.'
		},
		{
			en: "`city <> 'Berlin'` is NULL when the city is missing, so those rows drop out. Add them back with `OR`.",
			de: "`city <> 'Berlin'` ist NULL, wenn die Stadt fehlt, deshalb fallen diese Zeilen raus. Hol sie mit `OR` zurück."
		},
		{
			en: "`SELECT name FROM customers WHERE city <> 'Berlin' OR city IS NULL`.",
			de: "`SELECT name FROM customers WHERE city <> 'Berlin' OR city IS NULL`."
		}
	],
	success: {
		en: 'The list is complete. Without `OR city IS NULL`, Lucas Martin and Jonas Weber would have missed the newsletter.',
		de: 'Die Liste ist vollständig. Ohne `OR city IS NULL` hätten Lucas Martin und Jonas Weber den Newsletter verpasst.'
	},
	start: 'SELECT name, email, city FROM customers WHERE email = NULL;'
};

const priceList: Mission = {
	id: 'null-price-list',
	chapter: 'null',
	title: { en: 'The missing price', de: 'Der fehlende Preis' },
	story: {
		en: `The shop is printing a new price list, and one book still has no price. The owner wants to know which one, so she can set a price before the list goes out.

The list itself shows every book, most expensive first. A book without a price belongs at the very end, not at the top. And the accountant wants the value of the stock for every book (price times stock), with 0 instead of an empty cell where the price is missing.`,
		de: `Der Laden druckt eine neue Preisliste, und ein Buch hat noch keinen Preis. Die Inhaberin will wissen, welches, damit sie einen Preis festlegen kann, bevor die Liste rausgeht.

Die Liste selbst zeigt jedes Buch, das teuerste zuerst. Ein Buch ohne Preis gehört ganz ans Ende, nicht nach oben. Und die Buchhaltung möchte für jedes Buch den Wert des Bestands (Preis mal Bestand), mit 0 statt einer leeren Zelle, wo der Preis fehlt.`
	},
	goals: [
		{
			id: 'no-price',
			label: {
				en: 'Show the title of the book without a price',
				de: 'Zeig den Titel des Buchs ohne Preis'
			},
			query: 'SELECT title FROM books WHERE price IS NULL'
		},
		{
			id: 'sorted',
			label: {
				en: 'Show title and price of every book, most expensive first, the book without a price last',
				de: 'Zeig Titel und Preis jedes Buchs, das teuerste zuerst, das Buch ohne Preis zuletzt'
			},
			query: 'SELECT title, price FROM books ORDER BY price DESC NULLS LAST'
		},
		{
			id: 'stock-value',
			label: {
				en: 'Show every title with the value of its stock (price times stock), 0 where the price is missing',
				de: 'Zeig jeden Titel mit dem Wert seines Bestands (Preis mal Bestand), 0, wo der Preis fehlt'
			},
			query: 'SELECT title, COALESCE(price, 0) * stock FROM books'
		}
	],
	hints: [
		{
			en: 'A missing price is found with `IS NULL`, not with `= NULL`.',
			de: 'Einen fehlenden Preis findest du mit `IS NULL`, nicht mit `= NULL`.'
		},
		{
			en: 'Where NULL ends up when sorting depends on the dialect. `NULLS LAST` after the sort key puts it at the end in PostgreSQL and SQLite.',
			de: 'Wohin NULL beim Sortieren kommt, hängt vom Dialekt ab. `NULLS LAST` nach dem Sortierschlüssel setzt es in PostgreSQL und SQLite ans Ende.'
		},
		{
			en: '`price * stock` is NULL when the price is NULL, even if the stock is 0. `COALESCE(price, 0)` uses 0 instead.',
			de: '`price * stock` ist NULL, wenn der Preis NULL ist, selbst wenn der Bestand 0 ist. `COALESCE(price, 0)` nimmt stattdessen 0.'
		},
		{
			en: '`SELECT title, price FROM books ORDER BY price DESC NULLS LAST` and `SELECT title, COALESCE(price, 0) * stock FROM books`.',
			de: '`SELECT title, price FROM books ORDER BY price DESC NULLS LAST` und `SELECT title, COALESCE(price, 0) * stock FROM books`.'
		}
	],
	success: {
		en: 'The price list is ready. In PostgreSQL, `ORDER BY price DESC` alone would have put "The Weather Book" at the top, because PostgreSQL treats NULL as larger than every price.',
		de: 'Die Preisliste ist fertig. In PostgreSQL hätte `ORDER BY price DESC` allein „The Weather Book“ ganz nach oben gesetzt, weil PostgreSQL NULL wie einen Wert behandelt, der größer ist als jeder Preis.'
	},
	start: 'SELECT title, price FROM books ORDER BY price DESC;'
};

export default [gaps, priceList];
