import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'Subqueries that look outside: correlated and EXISTS',
		de: 'Unterabfragen, die nach außen schauen: korreliert und EXISTS'
	},
	summary: {
		en: 'A correlated subquery reads a column of the outer row and runs once per row. EXISTS only asks whether it finds anything.',
		de: 'Eine korrelierte Unterabfrage liest eine Spalte der äußeren Zeile und läuft einmal pro Zeile. EXISTS fragt nur, ob sie etwas findet.'
	},
	related: ['subqueries/in-subqueries', 'joins/left-join']
} satisfies ModuleMetaInput;
