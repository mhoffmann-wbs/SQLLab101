import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: "What's in both, what's missing: INTERSECT and EXCEPT",
		de: 'Was in beiden ist, was fehlt: INTERSECT und EXCEPT'
	},
	summary: {
		en: 'Keep the rows two results share, or the rows only the first one has.',
		de: 'Behalte die Zeilen, die zwei Ergebnisse teilen, oder die, die nur das erste hat.'
	},
	related: ['set-operations/union', 'subqueries/in-subqueries']
} satisfies ModuleMetaInput;
