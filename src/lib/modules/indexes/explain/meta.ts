import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'Reading a query plan: EXPLAIN',
		de: 'Einen Abfrageplan lesen: EXPLAIN'
	},
	summary: {
		en: 'EXPLAIN shows how the database will run a query: a full scan or an index, in which order, at what estimated cost.',
		de: 'EXPLAIN zeigt, wie die Datenbank eine Abfrage ausführen wird: Full Scan oder Index, in welcher Reihenfolge, zu welchen geschätzten Kosten.'
	},
	related: ['indexes/how-indexes-work', 'indexes/choosing-indexes', 'joins/inner-join']
} satisfies ModuleMetaInput;
