import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Columns have data types', de: 'Spalten haben Datentypen' },
	summary: {
		en: 'Whole numbers, decimals, text and dates: the type decides what a column can hold.',
		de: 'Ganze Zahlen, Dezimalzahlen, Text und Datum: Der Typ bestimmt, was eine Spalte aufnehmen kann.'
	},
	related: ['tables/what-is-a-table', 'tables/database-schema', 'filtering/where']
} satisfies ModuleMetaInput;
