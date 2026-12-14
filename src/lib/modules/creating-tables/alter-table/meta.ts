import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Change a table with ALTER TABLE', de: 'Tabellen ändern mit ALTER TABLE' },
	summary: {
		en: 'Add, rename and drop columns, or rename the table, without losing its rows. SQLite can do less than PostgreSQL.',
		de: 'Spalten hinzufügen, umbenennen und entfernen oder die Tabelle umbenennen, ohne ihre Zeilen zu verlieren. SQLite kann weniger als PostgreSQL.'
	},
	related: ['creating-tables/create-table', 'changing-data/update']
} satisfies ModuleMetaInput;
