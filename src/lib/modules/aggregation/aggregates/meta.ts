import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Count, sum, average', de: 'Zählen, summieren, mitteln' },
	summary: {
		en: 'Aggregate functions turn many rows into one value: COUNT, SUM, AVG, MIN and MAX.',
		de: 'Aggregatfunktionen machen aus vielen Zeilen einen Wert: COUNT, SUM, AVG, MIN und MAX.'
	},
	related: ['null/what-is-null', 'aggregation/group-by']
} satisfies ModuleMetaInput;
