// The plan of one join, split into parts the PlanReader lesson explains. The parts joined together
// are exactly what the engines print (`indexes.test.ts` checks it), so the lesson shows a real plan.
import type { Localized } from '#lib/i18n/langs.ts';

export const joinQuery = String.raw`SELECT c.name, o.ordered_on
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE c.id = 1`;

export type PartKey =
	| 'nested'
	| 'arrow'
	| 'indexScan'
	| 'seqScan'
	| 'on'
	| 'cost'
	| 'rows'
	| 'width'
	| 'indexCond'
	| 'filter'
	| 'search'
	| 'scan'
	| 'alias'
	| 'pk';

/** A line of a plan: plain text, or [text, part] for a part that has an explanation. */
export type Segment = string | [string, PartKey];

const est = (cost: string, rows: number, width: number): Segment[] => [
	'  (',
	[`cost=${cost}`, 'cost'],
	' ',
	[`rows=${rows}`, 'rows'],
	' ',
	[`width=${width}`, 'width'],
	')'
];

export const plans: { postgres: Segment[][]; sqlite: Segment[][] } = {
	postgres: [
		[['Nested Loop', 'nested'], ...est('0.15..32.35', 6, 36)],
		[
			'  ',
			['->', 'arrow'],
			'  ',
			['Index Scan using customers_pkey', 'indexScan'],
			' ',
			['on customers c', 'on'],
			...est('0.15..8.17', 1, 36)
		],
		['        ', ['Index Cond: (id = 1)', 'indexCond']],
		[
			'  ',
			['->', 'arrow'],
			'  ',
			['Seq Scan', 'seqScan'],
			' ',
			['on orders o', 'on'],
			...est('0.00..24.12', 6, 8)
		],
		['        ', ['Filter: (customer_id = 1)', 'filter']]
	],
	sqlite: [
		[['SEARCH', 'search'], ' ', ['c', 'alias'], ' ', ['USING INTEGER PRIMARY KEY (rowid=?)', 'pk']],
		[['SCAN', 'scan'], ' ', ['o', 'alias']]
	]
};

export const lineText = (line: Segment[]) =>
	line.map((s) => (typeof s === 'string' ? s : s[0])).join('');

export const explanations: Record<PartKey, Localized> = {
	nested: {
		en: 'Nested Loop: a join. For each row of the first step below it, the database runs the second step to find the matching rows. The steps underneath run first and hand their rows up.',
		de: 'Nested Loop: ein Join. Für jede Zeile aus dem ersten Schritt darunter führt die Datenbank den zweiten Schritt aus, um die passenden Zeilen zu finden. Die Schritte darunter laufen zuerst und reichen ihre Zeilen nach oben.'
	},
	arrow: {
		en: '->  marks a step that feeds the step above it. The deeper a line is indented, the earlier it runs. Read a PostgreSQL plan from the inside out.',
		de: '->  markiert einen Schritt, der den Schritt darüber beliefert. Je tiefer eine Zeile eingerückt ist, desto früher läuft sie. Lies einen PostgreSQL-Plan von innen nach außen.'
	},
	indexScan: {
		en: 'Index Scan using customers_pkey: a lookup in the index of the primary key. The database jumps to the matching entries and fetches only those rows.',
		de: 'Index Scan using customers_pkey: eine Suche im Index des Primärschlüssels. Die Datenbank springt zu den passenden Einträgen und holt nur diese Zeilen.'
	},
	seqScan: {
		en: 'Seq Scan: a full scan. The database reads every row of the table, from the first to the last.',
		de: 'Seq Scan: ein Full Scan. Die Datenbank liest jede Zeile der Tabelle, von der ersten bis zur letzten.'
	},
	on: {
		en: 'The table this step reads, with the alias from the query.',
		de: 'Die Tabelle, die dieser Schritt liest, mit dem Alias aus der Abfrage.'
	},
	cost: {
		en: 'cost=start..total: the planner’s estimate of the work, in its own units (roughly: reading one page in order costs 1). The first number is the work before the first row comes out, the second the work for all rows. Compare costs between plans, don’t read them as milliseconds.',
		de: 'cost=Start..Gesamt: die Schätzung des Planers für die Arbeit, in eigenen Einheiten (grob: eine Seite der Reihe nach zu lesen kostet 1). Die erste Zahl ist die Arbeit, bevor die erste Zeile herauskommt, die zweite die Arbeit für alle Zeilen. Vergleich Kosten zwischen Plänen, lies sie nicht als Millisekunden.'
	},
	rows: {
		en: 'rows: how many rows the planner expects from this step. It is a guess from statistics: customer 1 really has 3 orders, the estimate says 6. Big misses lead to bad plans.',
		de: 'rows: wie viele Zeilen der Planer von diesem Schritt erwartet. Es ist eine Schätzung aus Statistiken: Kunde 1 hat wirklich 3 Bestellungen, die Schätzung sagt 6. Große Fehlschätzungen führen zu schlechten Plänen.'
	},
	width: {
		en: 'width: the estimated size of one result row in bytes.',
		de: 'width: die geschätzte Größe einer Ergebniszeile in Bytes.'
	},
	indexCond: {
		en: 'Index Cond: the condition the index answers. Only rows that satisfy it are read at all.',
		de: 'Index Cond: die Bedingung, die der Index beantwortet. Nur Zeilen, die sie erfüllen, werden überhaupt gelesen.'
	},
	filter: {
		en: 'Filter: a condition checked row by row after reading. Here it is the join condition with c.id = 1 filled in: every order is read and most are thrown away. A Filter on a big table is the place to look for a missing index.',
		de: 'Filter: eine Bedingung, die nach dem Lesen Zeile für Zeile geprüft wird. Hier ist es die Join-Bedingung mit eingesetztem c.id = 1: Jede Bestellung wird gelesen, die meisten werden verworfen. Ein Filter auf einer großen Tabelle ist die Stelle, an der ein Index fehlen könnte.'
	},
	search: {
		en: 'SEARCH: SQLite jumps to the matching rows through an index or the primary key, instead of reading the whole table.',
		de: 'SEARCH: SQLite springt über einen Index oder den Primärschlüssel zu den passenden Zeilen, statt die ganze Tabelle zu lesen.'
	},
	scan: {
		en: 'SCAN: SQLite reads the whole table (a full scan). SCAN … USING INDEX means it reads a whole index in order, which is still every entry.',
		de: 'SCAN: SQLite liest die ganze Tabelle (ein Full Scan). SCAN … USING INDEX heißt, dass es einen ganzen Index der Reihe nach liest, also trotzdem jeden Eintrag.'
	},
	alias: {
		en: 'The table, by its alias in the query. SQLite lists one line per table, in loop order: the first line is the outer loop, and for each of its rows the next line runs once.',
		de: 'Die Tabelle, mit ihrem Alias aus der Abfrage. SQLite schreibt eine Zeile pro Tabelle, in der Reihenfolge der Schleifen: Die erste Zeile ist die äußere Schleife, und für jede ihrer Zeilen läuft die nächste Zeile einmal.'
	},
	pk: {
		en: 'USING INTEGER PRIMARY KEY (rowid=?): the lookup uses the primary key. In SQLite an INTEGER PRIMARY KEY is the row id the table is stored by, so this is the fastest lookup there is. (rowid=?) is the condition, with ? for the value.',
		de: 'USING INTEGER PRIMARY KEY (rowid=?): Die Suche nutzt den Primärschlüssel. In SQLite ist ein INTEGER PRIMARY KEY die Zeilen-ID, nach der die Tabelle gespeichert ist, das ist also die schnellste Suche überhaupt. (rowid=?) ist die Bedingung, mit ? für den Wert.'
	}
};
