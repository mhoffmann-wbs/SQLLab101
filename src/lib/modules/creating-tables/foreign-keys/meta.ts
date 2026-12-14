import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Foreign keys', de: 'Fremdschlüssel' },
	summary: {
		en: 'REFERENCES makes the database check that a value exists in another table, and decides what happens when that row is deleted.',
		de: 'REFERENCES lässt die Datenbank prüfen, dass ein Wert in einer anderen Tabelle existiert, und legt fest, was beim Löschen dieser Zeile passiert.'
	},
	related: ['changing-data/delete', 'joins/inner-join']
} satisfies ModuleMetaInput;
