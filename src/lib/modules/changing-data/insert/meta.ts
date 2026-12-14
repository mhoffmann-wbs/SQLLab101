import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'Add rows: INSERT',
		de: 'Zeilen hinzufügen: INSERT'
	},
	summary: {
		en: 'INSERT INTO adds new rows, from values you type or from the result of a SELECT. Columns you leave out become NULL.',
		de: 'INSERT INTO fügt neue Zeilen hinzu, aus eingetippten Werten oder aus dem Ergebnis eines SELECT. Weggelassene Spalten werden NULL.'
	},
	related: ['changing-data/upsert', 'null/what-is-null']
} satisfies ModuleMetaInput;
