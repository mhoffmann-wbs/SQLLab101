// Chapter 3 missions: filtering & sorting.
import type { Mission } from './types.ts';

const sale: Mission = {
	id: 'filtering-summer-sale',
	chapter: 'filtering',
	title: { en: 'Summer sale', de: 'Sommerschlussverkauf' },
	story: {
		en: `The summer sale starts on Monday and the owner is planning the newsletter. She needs three lists, each with only the books that fit.

First the bargains: everything under 12. Then the recent books you can actually ship: published in 2020 or later and with at least one copy in stock. And a reader wrote in asking for "that book with Glass in the title". Find every title that contains the word Glass.`,
		de: `Am Montag beginnt der Sommerschlussverkauf, und die Inhaberin plant den Newsletter. Sie braucht drei Listen, jede nur mit den passenden Büchern.

Zuerst die Schnäppchen: alles unter 12. Dann die neueren Bücher, die du auch liefern kannst: erschienen 2020 oder später und mindestens ein Exemplar auf Lager. Außerdem hat eine Leserin nach „dem Buch mit Glass im Titel“ gefragt. Finde jeden Titel, der das Wort Glass enthält.`
	},
	goals: [
		{
			id: 'cheap',
			label: {
				en: 'Show the title and price of every book that costs less than 12',
				de: 'Zeig Titel und Preis jedes Buchs, das weniger als 12 kostet'
			},
			query: 'SELECT title, price FROM books WHERE price < 12'
		},
		{
			id: 'recent',
			label: {
				en: 'Show the titles of books published in 2020 or later that are in stock',
				de: 'Zeig die Titel der Bücher ab Erscheinungsjahr 2020, die auf Lager sind'
			},
			query: 'SELECT title FROM books WHERE published_year >= 2020 AND stock > 0'
		},
		{
			id: 'glass',
			label: {
				en: 'Show every title that contains the word Glass',
				de: 'Zeig jeden Titel, der das Wort Glass enthält'
			},
			query: "SELECT title FROM books WHERE title LIKE '%Glass%'"
		}
	],
	hints: [
		{
			en: '`WHERE` comes after `FROM` and keeps only the rows for which the condition is true.',
			de: '`WHERE` steht nach `FROM` und behält nur die Zeilen, für die die Bedingung wahr ist.'
		},
		{
			en: 'Two conditions that must both hold are joined with `AND`. "In stock" means `stock > 0`.',
			de: 'Zwei Bedingungen, die beide gelten müssen, verbindest du mit `AND`. „Auf Lager“ heißt `stock > 0`.'
		},
		{
			en: 'With `LIKE`, `%` stands for any text, even none. Glass can be anywhere in the title, so you need a `%` on both sides.',
			de: 'Bei `LIKE` steht `%` für beliebigen Text, auch für gar keinen. Glass kann irgendwo im Titel stehen, also brauchst du auf beiden Seiten ein `%`.'
		},
		{
			en: "`SELECT title FROM books WHERE published_year >= 2020 AND stock > 0` and `SELECT title FROM books WHERE title LIKE '%Glass%'`.",
			de: "`SELECT title FROM books WHERE published_year >= 2020 AND stock > 0` und `SELECT title FROM books WHERE title LIKE '%Glass%'`."
		}
	],
	success: {
		en: 'The newsletter is ready. "Untitled Draft" is from 2024 but has no copies, so `AND` kept it out of the second list.',
		de: 'Der Newsletter steht. „Untitled Draft“ ist von 2024, hat aber keine Exemplare. Deshalb hat `AND` es aus der zweiten Liste herausgehalten.'
	},
	start: 'SELECT title, price FROM books;'
};

const reorder: Mission = {
	id: 'filtering-reorder',
	chapter: 'filtering',
	title: { en: 'Time to reorder', de: 'Zeit nachzubestellen' },
	story: {
		en: `The warehouse is running low and you're writing the next order to the publishers. Start with the books that are almost gone: the three with the fewest copies left, leaving out the ones that are already sold out. Put the smallest stock first.

While you're at it, customer service wants the customers in Germany and the UK in alphabetical order, and the accountant wants every order from the first quarter of 2024 (January to March), oldest first.`,
		de: `Im Lager wird es knapp, und du schreibst die nächste Bestellung an die Verlage. Fang mit den Büchern an, die fast weg sind: die drei mit den wenigsten Exemplaren, ohne die schon ausverkauften. Der kleinste Bestand kommt zuerst.

Wenn du schon dabei bist: Der Kundenservice möchte die Kundschaft aus Deutschland und Großbritannien alphabetisch sortiert, und die Buchhaltung möchte jede Bestellung aus dem ersten Quartal 2024 (Januar bis März), die älteste zuerst.`
	},
	goals: [
		{
			id: 'low-stock',
			label: {
				en: 'Show title and stock of the three books with the fewest copies, not counting sold-out books, smallest stock first',
				de: 'Zeig Titel und Bestand der drei Bücher mit den wenigsten Exemplaren, ohne ausverkaufte, kleinster Bestand zuerst'
			},
			query: 'SELECT title, stock FROM books WHERE stock > 0 ORDER BY stock LIMIT 3'
		},
		{
			id: 'customers',
			label: {
				en: 'Show name and country of the customers in Germany or the UK, sorted by name',
				de: 'Zeig Name und Land der Kundschaft aus Deutschland oder Großbritannien, nach Name sortiert'
			},
			query: "SELECT name, country FROM customers WHERE country IN ('Germany', 'UK') ORDER BY name"
		},
		{
			id: 'q1',
			label: {
				en: 'Show id and date of every order from January to March 2024, oldest first',
				de: 'Zeig id und Datum jeder Bestellung von Januar bis März 2024, die älteste zuerst'
			},
			query:
				"SELECT id, ordered_on FROM orders WHERE ordered_on BETWEEN '2024-01-01' AND '2024-03-31' ORDER BY ordered_on"
		}
	],
	hints: [
		{
			en: 'The clauses always come in this order: `SELECT … FROM … WHERE … ORDER BY … LIMIT …`.',
			de: 'Die Klauseln stehen immer in dieser Reihenfolge: `SELECT … FROM … WHERE … ORDER BY … LIMIT …`.'
		},
		{
			en: '`ORDER BY` sorts from small to large unless you add `DESC`. Filter the sold-out books away first with `WHERE stock > 0`.',
			de: '`ORDER BY` sortiert von klein nach groß, solange du kein `DESC` dazuschreibst. Filtere die ausverkauften Bücher vorher mit `WHERE stock > 0` heraus.'
		},
		{
			en: "`IN ('Germany', 'UK')` is short for two `=` conditions joined with `OR`. Dates are written as text: `'2024-01-01'`.",
			de: "`IN ('Germany', 'UK')` ist die Kurzform für zwei `=`-Bedingungen mit `OR`. Datumswerte schreibst du als Text: `'2024-01-01'`."
		},
		{
			en: "`SELECT id, ordered_on FROM orders WHERE ordered_on BETWEEN '2024-01-01' AND '2024-03-31' ORDER BY ordered_on`.",
			de: "`SELECT id, ordered_on FROM orders WHERE ordered_on BETWEEN '2024-01-01' AND '2024-03-31' ORDER BY ordered_on`."
		}
	],
	success: {
		en: 'The order to the publishers can go out. Without `WHERE stock > 0`, the three sold-out books would have taken all three places on your list.',
		de: 'Die Bestellung an die Verlage kann raus. Ohne `WHERE stock > 0` hätten die drei ausverkauften Bücher alle drei Plätze deiner Liste belegt.'
	},
	start: 'SELECT title, stock FROM books;'
};

export default [sale, reorder];
