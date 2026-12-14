import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'Running totals and moving averages',
		de: 'Laufende Summen und gleitende Durchschnitte'
	},
	summary: {
		en: 'ORDER BY inside OVER turns an aggregate into a running total, and a frame chooses which rows around the current one it uses.',
		de: 'ORDER BY in OVER macht aus einer Aggregatfunktion eine laufende Summe, und ein Frame wählt, welche Zeilen um die aktuelle sie benutzt.'
	},
	related: ['window-functions/over-partition', 'aggregation/aggregates']
} satisfies ModuleMetaInput;
