import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Name your steps with WITH', de: 'Zwischenschritte benennen mit WITH' },
	summary: {
		en: 'A subquery in FROM is a table you can query again. WITH gives that step a name and lets the query read top to bottom.',
		de: 'Eine Unterabfrage in FROM ist eine Tabelle, die du erneut abfragen kannst. WITH gibt dem Schritt einen Namen und lässt die Abfrage von oben nach unten lesen.'
	},
	related: ['aggregation/group-by', 'joins/inner-join']
} satisfies ModuleMetaInput;
