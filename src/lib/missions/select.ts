// Chapter 2 missions: SELECT basics.
import type { Mission } from './types.ts';

const priceList: Mission = {
	id: 'select-price-list',
	chapter: 'select',
	title: { en: 'A price list for the window', de: 'Eine Preisliste fürs Schaufenster' },
	story: {
		en: `The shop is putting a printed price list in the window of its pick-up point. \`SELECT *\` gives far too much: the list only needs the title and the price of each book.

Prices in the database are without tax, but the list in the window has to show what people pay: the price plus 19 % tax. Then the owner asks one more thing: which countries do the customers come from?`,
		de: `Der Laden hängt eine gedruckte Preisliste ins Fenster seiner Abholstation. \`SELECT *\` liefert viel zu viel: Die Liste braucht nur den Titel und den Preis jedes Buchs.

Die Preise in der Datenbank sind ohne Steuer, aber im Fenster muss stehen, was man bezahlt: der Preis plus 19 % Steuer. Danach will die Inhaberin noch etwas wissen: Aus welchen Ländern kommt die Kundschaft?`
	},
	goals: [
		{
			id: 'columns',
			label: {
				en: 'Show only the title and the price of every book',
				de: 'Zeig nur den Titel und den Preis jedes Buchs'
			},
			query: 'SELECT title, price FROM books'
		},
		{
			id: 'tax',
			label: {
				en: 'Show every title with its price including 19 % tax, in a column named price_with_tax',
				de: 'Zeig jeden Titel mit seinem Preis inklusive 19 % Steuer, in einer Spalte namens price_with_tax'
			},
			query: 'SELECT title, price * 1.19 AS price_with_tax FROM books',
			names: true
		},
		{
			id: 'countries',
			label: {
				en: 'List the countries your customers come from, each country once',
				de: 'Liste die Länder deiner Kundschaft auf, jedes Land nur einmal'
			},
			query: 'SELECT DISTINCT country FROM customers'
		}
	],
	hints: [
		{
			en: 'After `SELECT`, list only the columns you want, separated by commas.',
			de: 'Schreib nach `SELECT` nur die Spalten, die du brauchst, durch Kommas getrennt.'
		},
		{
			en: 'You can compute with a column: `price * 1.19`. `AS` gives the new column a name.',
			de: 'Du kannst mit einer Spalte rechnen: `price * 1.19`. `AS` gibt der neuen Spalte einen Namen.'
		},
		{
			en: '`DISTINCT` right after `SELECT` removes rows that repeat. The country is in `customers.country`.',
			de: '`DISTINCT` direkt nach `SELECT` entfernt Zeilen, die sich wiederholen. Das Land steht in `customers.country`.'
		},
		{
			en: '`SELECT title, price * 1.19 AS price_with_tax FROM books` and `SELECT DISTINCT country FROM customers`.',
			de: '`SELECT title, price * 1.19 AS price_with_tax FROM books` und `SELECT DISTINCT country FROM customers`.'
		}
	],
	success: {
		en: 'Your price list is ready, and the shop sells to customers in four countries. Notice that "The Weather Book" has no price yet: `NULL * 1.19` is `NULL` again.',
		de: 'Deine Preisliste steht, und der Laden verkauft in vier Länder. „The Weather Book“ hat noch keinen Preis: `NULL * 1.19` ergibt wieder `NULL`.'
	},
	start: 'SELECT * FROM books;'
};

const stockCheck: Mission = {
	id: 'select-stock-check',
	chapter: 'select',
	title: { en: 'Stock check', de: 'Inventur' },
	story: {
		en: `It's the end of the month and the accountant needs numbers. First, how much money is sitting on the shelves: for each book, the number of copies times the price.

Then the warehouse wants a short list to start counting with: the first five books by id. And marketing asks where your customers live: every combination of country and city that occurs.`,
		de: `Der Monat ist zu Ende, und die Buchhaltung braucht Zahlen. Zuerst: Wie viel Geld steht in den Regalen? Für jedes Buch die Anzahl der Exemplare mal den Preis.

Dann möchte das Lager eine kurze Liste, mit der es mit dem Zählen anfangen kann: die ersten fünf Bücher nach id. Und das Marketing fragt, wo deine Kundschaft wohnt: jede Kombination aus Land und Stadt, die vorkommt.`
	},
	goals: [
		{
			id: 'value',
			label: {
				en: 'Show every title with stock times price, in a column named stock_value',
				de: 'Zeig jeden Titel mit Bestand mal Preis, in einer Spalte namens stock_value'
			},
			query: 'SELECT title, stock * price AS stock_value FROM books',
			names: true
		},
		{
			id: 'first-five',
			label: {
				en: 'Show the id and title of the first five books by id',
				de: 'Zeig id und Titel der ersten fünf Bücher nach id'
			},
			query: 'SELECT id, title FROM books ORDER BY id LIMIT 5'
		},
		{
			id: 'places',
			label: {
				en: 'List every combination of country and city where customers live, each once',
				de: 'Liste jede Kombination aus Land und Stadt deiner Kundschaft auf, jede nur einmal'
			},
			query: 'SELECT DISTINCT country, city FROM customers'
		}
	],
	hints: [
		{
			en: 'Multiply two columns with `*` and name the result with `AS`.',
			de: 'Multipliziere zwei Spalten mit `*` und benenne das Ergebnis mit `AS`.'
		},
		{
			en: '`LIMIT 5` keeps five rows, but which five is only fixed if you sort first: `ORDER BY id`.',
			de: '`LIMIT 5` behält fünf Zeilen, aber welche fünf, steht erst fest, wenn du vorher sortierst: `ORDER BY id`.'
		},
		{
			en: '`DISTINCT` works on the whole row: with two columns, a pair is removed only if both values repeat.',
			de: '`DISTINCT` wirkt auf die ganze Zeile: Bei zwei Spalten fällt ein Paar nur weg, wenn beide Werte sich wiederholen.'
		},
		{
			en: '`SELECT id, title FROM books ORDER BY id LIMIT 5` and `SELECT DISTINCT country, city FROM customers`.',
			de: '`SELECT id, title FROM books ORDER BY id LIMIT 5` und `SELECT DISTINCT country, city FROM customers`.'
		}
	],
	success: {
		en: 'The accountant has the numbers. Berlin appears only once although two customers live there: `DISTINCT` keeps one row per combination. A missing city counts as one combination too.',
		de: 'Die Buchhaltung hat ihre Zahlen. Berlin steht nur einmal in der Liste, obwohl dort zwei Kundinnen wohnen: `DISTINCT` behält eine Zeile pro Kombination. Auch eine fehlende Stadt zählt als eine Kombination.'
	},
	start: 'SELECT * FROM books;'
};

export default [priceList, stockCheck];
