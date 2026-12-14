// Chapter 9 missions: set operations.
import type { Mission } from './types.ts';

const invitations: Mission = {
	id: 'set-operations-reading-night',
	chapter: 'set-operations',
	title: { en: 'The reading night', de: 'Der Leseabend' },
	story: {
		en: `The shop is planning a reading night and wants to invite authors and customers alike. Authors and customers live in two different tables, so you will combine results instead of joining tables.

First one guest list with every name, authors and customers together. Then, to choose the theme of the evening, the countries that have both an author and a customer. And finally the countries the shop has customers in but no author yet: that's where the owner wants to look for new writers.`,
		de: `Der Laden plant einen Leseabend und will Autoren und Kundschaft gleichermaßen einladen. Autoren und Kunden stehen in zwei verschiedenen Tabellen, also kombinierst du Ergebnisse, statt Tabellen zu verbinden.

Zuerst eine Gästeliste mit jedem Namen, Autoren und Kunden zusammen. Dann, um das Thema des Abends zu wählen, die Länder, in denen es sowohl einen Autor als auch einen Kunden gibt. Und zum Schluss die Länder, in denen der Laden Kunden, aber noch keinen Autor hat: Dort will die Inhaberin nach neuen Schreibenden suchen.`
	},
	goals: [
		{
			id: 'guests',
			label: {
				en: 'Show one list with the name of every author and every customer',
				de: 'Zeig eine Liste mit dem Namen jedes Autors und jedes Kunden'
			},
			query: 'SELECT name FROM authors UNION SELECT name FROM customers'
		},
		{
			id: 'both',
			label: {
				en: 'Show the countries that have at least one author and at least one customer',
				de: 'Zeig die Länder, die mindestens einen Autor und mindestens einen Kunden haben'
			},
			query: 'SELECT country FROM authors INTERSECT SELECT country FROM customers'
		},
		{
			id: 'customers-only',
			label: {
				en: 'Show the countries that have customers but no author',
				de: 'Zeig die Länder, die Kunden, aber keinen Autor haben'
			},
			query: 'SELECT country FROM customers EXCEPT SELECT country FROM authors'
		}
	],
	hints: [
		{
			en: '`SELECT name FROM authors UNION SELECT name FROM customers` stacks both lists. Both SELECTs need the same number of columns.',
			de: '`SELECT name FROM authors UNION SELECT name FROM customers` stapelt beide Listen. Beide SELECTs brauchen gleich viele Spalten.'
		},
		{
			en: '`INTERSECT` keeps the rows that appear in both results. Compare the `country` column of both tables.',
			de: '`INTERSECT` behält die Zeilen, die in beiden Ergebnissen vorkommen. Vergleiche die Spalte `country` beider Tabellen.'
		},
		{
			en: '`EXCEPT` keeps the rows of the first result that are missing in the second one, so the order matters: customers first, then authors.',
			de: '`EXCEPT` behält die Zeilen des ersten Ergebnisses, die im zweiten fehlen, die Reihenfolge zählt also: zuerst die Kunden, dann die Autoren.'
		},
		{
			en: '`SELECT name FROM authors UNION SELECT name FROM customers`, then `SELECT country FROM authors INTERSECT SELECT country FROM customers`, then `SELECT country FROM customers EXCEPT SELECT country FROM authors`.',
			de: '`SELECT name FROM authors UNION SELECT name FROM customers`, dann `SELECT country FROM authors INTERSECT SELECT country FROM customers`, dann `SELECT country FROM customers EXCEPT SELECT country FROM authors`.'
		}
	],
	success: {
		en: 'The invitations can go out. Germany and the UK have both authors and customers; in Italy and France the shop still needs writers.',
		de: 'Die Einladungen können raus. Deutschland und Großbritannien haben Autoren und Kunden; in Italien und Frankreich fehlen dem Laden noch Schreibende.'
	},
	start: 'SELECT name, country FROM authors;'
};

// Q1 = January to March 2024, Q3 = July to September 2024.
const q1 =
	"SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.ordered_on BETWEEN '2024-01-01' AND '2024-03-31'";
const q3 =
	"SELECT c.name FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.ordered_on BETWEEN '2024-07-01' AND '2024-09-30'";

const seasons: Mission = {
	id: 'set-operations-seasons',
	chapter: 'set-operations',
	title: { en: 'Winter and summer customers', de: 'Winter- und Sommerkundschaft' },
	story: {
		en: `The owner compares two seasons of 2024: the first quarter (January to March) and the third quarter (July to September). For each season you can list the customers who ordered with a join and a date filter. The questions are about how the two lists relate.

First everyone who ordered in at least one of the two seasons. Then the loyal ones who ordered in both. And finally those who ordered in the first quarter but not in the third: they get a "we miss you" voucher.`,
		de: `Die Inhaberin vergleicht zwei Zeiträume von 2024: das erste Quartal (Januar bis März) und das dritte Quartal (Juli bis September). Für jeden Zeitraum kannst du die Kunden, die bestellt haben, mit einem Join und einem Datumsfilter auflisten. Die Fragen drehen sich darum, wie die beiden Listen zusammenhängen.

Zuerst alle, die in mindestens einem der beiden Zeiträume bestellt haben. Dann die Treuen, die in beiden bestellt haben. Und zum Schluss die, die im ersten Quartal bestellt haben, aber nicht im dritten: Sie bekommen einen Gutschein „Wir vermissen dich“.`
	},
	goals: [
		{
			id: 'either',
			label: {
				en: 'Show the name of every customer who ordered in Q1 or in Q3 (each name once)',
				de: 'Zeig den Namen jedes Kunden, der in Q1 oder in Q3 bestellt hat (jeden Namen einmal)'
			},
			query: `${q1} UNION ${q3}`
		},
		{
			id: 'both',
			label: {
				en: 'Show the name of every customer who ordered in Q1 and in Q3',
				de: 'Zeig den Namen jedes Kunden, der in Q1 und in Q3 bestellt hat'
			},
			query: `${q1} INTERSECT ${q3}`
		},
		{
			id: 'lapsed',
			label: {
				en: 'Show the name of every customer who ordered in Q1 but not in Q3',
				de: 'Zeig den Namen jedes Kunden, der in Q1, aber nicht in Q3 bestellt hat'
			},
			query: `${q1} EXCEPT ${q3}`
		}
	],
	hints: [
		{
			en: "Start with one season: join `customers` to `orders` and keep `ordered_on BETWEEN '2024-01-01' AND '2024-03-31'`. Then write the same query for July to September.",
			de: "Fang mit einem Zeitraum an: Verbinde `customers` mit `orders` und behalte `ordered_on BETWEEN '2024-01-01' AND '2024-03-31'`. Dann schreib dieselbe Abfrage für Juli bis September."
		},
		{
			en: 'Put `UNION` between the two queries for "in one of them". UNION also removes the names that appear twice, so you don\'t need DISTINCT.',
			de: 'Setz `UNION` zwischen die beiden Abfragen für „in einem davon“. UNION entfernt auch die Namen, die doppelt vorkommen, du brauchst also kein DISTINCT.'
		},
		{
			en: '"In both" is `INTERSECT`, "in the first but not the second" is `EXCEPT`, with the Q1 query first.',
			de: '„In beiden“ ist `INTERSECT`, „im ersten, aber nicht im zweiten“ ist `EXCEPT`, mit der Q1-Abfrage zuerst.'
		},
		{
			en: `\`${q1} UNION ${q3}\`; replace UNION with INTERSECT and then with EXCEPT for the other two goals.`,
			de: `\`${q1} UNION ${q3}\`; ersetze UNION durch INTERSECT und dann durch EXCEPT für die beiden anderen Ziele.`
		}
	],
	success: {
		en: 'One query per season, three answers: UNION for "either", INTERSECT for "both", EXCEPT for "only the first". Emma Schulz gets the voucher.',
		de: 'Eine Abfrage pro Zeitraum, drei Antworten: UNION für „eins davon“, INTERSECT für „beide“, EXCEPT für „nur das erste“. Emma Schulz bekommt den Gutschein.'
	},
	start: 'SELECT id, customer_id, ordered_on FROM orders;'
};

export default [invitations, seasons];
