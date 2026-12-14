import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Filter groups with HAVING', de: 'Gruppen filtern mit HAVING' },
	summary: {
		en: 'WHERE filters rows before grouping; HAVING filters whole groups afterwards.',
		de: 'WHERE filtert Zeilen vor dem Gruppieren, HAVING danach ganze Gruppen.'
	},
	related: ['aggregation/group-by', 'filtering/where']
} satisfies ModuleMetaInput;
