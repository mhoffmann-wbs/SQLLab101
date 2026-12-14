import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'What is a table?', de: 'Was ist eine Tabelle?' },
	summary: {
		en: 'Rows, columns and cells: the shape every piece of data in a database takes.',
		de: 'Zeilen, Spalten und Zellen: die Form, die alle Daten in einer Datenbank haben.'
	}
} satisfies ModuleMetaInput;
