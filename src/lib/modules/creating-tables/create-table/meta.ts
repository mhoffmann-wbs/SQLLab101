import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'Create a table: CREATE TABLE',
		de: 'Eine Tabelle anlegen: CREATE TABLE'
	},
	summary: {
		en: 'CREATE TABLE names the columns and gives each one a type and, if you like, a primary key. DROP TABLE removes the table again.',
		de: 'CREATE TABLE benennt die Spalten und gibt jeder einen Typ und, wenn du willst, einen Primärschlüssel. DROP TABLE entfernt die Tabelle wieder.'
	},
	related: ['changing-data/insert', 'creating-tables/constraints']
} satisfies ModuleMetaInput;
