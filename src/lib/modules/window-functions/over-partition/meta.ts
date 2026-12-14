import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'Aggregates that keep every row: OVER',
		de: 'Aggregate, die jede Zeile behalten: OVER'
	},
	summary: {
		en: 'Add OVER to an aggregate and it is computed over a window of rows, but no row disappears.',
		de: 'Setze OVER hinter ein Aggregat, und es wird über ein Fenster von Zeilen berechnet, ohne dass eine Zeile verschwindet.'
	},
	related: ['aggregation/group-by', 'subqueries/correlated-exists']
} satisfies ModuleMetaInput;
