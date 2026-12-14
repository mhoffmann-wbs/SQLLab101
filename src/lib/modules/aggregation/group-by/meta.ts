import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Groups with GROUP BY', de: 'Gruppen mit GROUP BY' },
	summary: {
		en: 'GROUP BY splits the rows into groups, and the aggregates then work once per group.',
		de: 'GROUP BY teilt die Zeilen in Gruppen auf, und die Aggregate rechnen dann einmal pro Gruppe.'
	},
	related: ['aggregation/aggregates', 'select/distinct']
} satisfies ModuleMetaInput;
