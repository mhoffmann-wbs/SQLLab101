import type { Localized } from '#lib/i18n/langs.ts';

export interface Chapter {
	id: string;
	number: number;
	title: Localized;
	summary: Localized;
}

/** Chapter order here is the order in navigation and on the start page. */
export const chapters: Chapter[] = [
	{
		id: 'tables',
		number: 1,
		title: { en: 'Tables & databases', de: 'Tabellen & Datenbanken' },
		summary: {
			en: 'What a database is: tables, rows, columns and data types.',
			de: 'Was eine Datenbank ist: Tabellen, Zeilen, Spalten und Datentypen.'
		}
	},
	{
		id: 'select',
		number: 2,
		title: { en: 'SELECT basics', de: 'SELECT-Grundlagen' },
		summary: {
			en: 'Pick columns, rename them, compute new ones and remove duplicates.',
			de: 'Spalten auswählen, umbenennen, neue berechnen und Duplikate entfernen.'
		}
	},
	{
		id: 'filtering',
		number: 3,
		title: { en: 'Filtering & sorting', de: 'Filtern & Sortieren' },
		summary: {
			en: 'Keep only the rows you need with WHERE, and put them in order with ORDER BY.',
			de: 'Mit WHERE nur die Zeilen behalten, die du brauchst, und sie mit ORDER BY ordnen.'
		}
	},
	{
		id: 'null',
		number: 4,
		title: { en: 'NULL', de: 'NULL' },
		summary: {
			en: 'Missing values, three-valued logic and the traps that come with them.',
			de: 'Fehlende Werte, dreiwertige Logik und die Fallen, die damit kommen.'
		}
	},
	{
		id: 'functions',
		number: 5,
		title: { en: 'Functions & expressions', de: 'Funktionen & Ausdrücke' },
		summary: {
			en: 'Work with text, numbers and dates, and decide with CASE.',
			de: 'Mit Text, Zahlen und Datumswerten arbeiten und mit CASE entscheiden.'
		}
	},
	{
		id: 'aggregation',
		number: 6,
		title: { en: 'Aggregation', de: 'Aggregation' },
		summary: {
			en: 'Count, sum and average per group with GROUP BY and HAVING.',
			de: 'Pro Gruppe zählen, summieren und mitteln mit GROUP BY und HAVING.'
		}
	},
	{
		id: 'joins',
		number: 7,
		title: { en: 'JOINs', de: 'JOINs' },
		summary: {
			en: 'Combine tables: watch which rows find a partner and which are left alone.',
			de: 'Tabellen verbinden: sieh zu, welche Zeilen einen Partner finden und welche allein bleiben.'
		}
	},
	{
		id: 'subqueries',
		number: 8,
		title: { en: 'Subqueries & CTEs', de: 'Unterabfragen & CTEs' },
		summary: {
			en: 'Queries inside queries, and WITH to give them names.',
			de: 'Abfragen in Abfragen und WITH, um ihnen Namen zu geben.'
		}
	},
	{
		id: 'set-operations',
		number: 9,
		title: { en: 'Set operations', de: 'Mengenoperationen' },
		summary: {
			en: 'Stack results with UNION, and compare them with INTERSECT and EXCEPT.',
			de: 'Ergebnisse mit UNION stapeln und mit INTERSECT und EXCEPT vergleichen.'
		}
	},
	{
		id: 'window-functions',
		number: 10,
		title: { en: 'Window functions', de: 'Fensterfunktionen' },
		summary: {
			en: 'Rankings, running totals and previous rows, without losing any rows.',
			de: 'Ranglisten, laufende Summen und Vorgängerzeilen, ohne Zeilen zu verlieren.'
		}
	},
	{
		id: 'changing-data',
		number: 11,
		title: { en: 'Changing data', de: 'Daten ändern' },
		summary: {
			en: 'INSERT, UPDATE and DELETE, and why a missing WHERE hurts.',
			de: 'INSERT, UPDATE und DELETE und warum ein fehlendes WHERE wehtut.'
		}
	},
	{
		id: 'creating-tables',
		number: 12,
		title: { en: 'Creating tables', de: 'Tabellen anlegen' },
		summary: {
			en: 'Data types, constraints, primary and foreign keys.',
			de: 'Datentypen, Constraints, Primär- und Fremdschlüssel.'
		}
	},
	{
		id: 'modelling',
		number: 13,
		title: { en: 'Modelling & normalisation', de: 'Modellierung & Normalisierung' },
		summary: {
			en: 'Split data into tables that fit together, without repeating yourself.',
			de: 'Daten so auf Tabellen verteilen, dass sie zusammenpassen und nichts doppelt steht.'
		}
	},
	{
		id: 'indexes',
		number: 14,
		title: { en: 'Indexes & EXPLAIN', de: 'Indizes & EXPLAIN' },
		summary: {
			en: 'Why some queries are fast: full scans, B-trees and query plans.',
			de: 'Warum manche Abfragen schnell sind: Full Scans, B-Bäume und Abfragepläne.'
		}
	},
	{
		id: 'transactions',
		number: 15,
		title: { en: 'Transactions', de: 'Transaktionen' },
		summary: {
			en: 'All or nothing: BEGIN, COMMIT, ROLLBACK and two users at once.',
			de: 'Alles oder nichts: BEGIN, COMMIT, ROLLBACK und zwei Nutzer gleichzeitig.'
		}
	}
];
