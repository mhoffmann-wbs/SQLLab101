import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Stack results with UNION', de: 'Ergebnisse stapeln mit UNION' },
	summary: {
		en: 'Put two results on top of each other, with or without removing duplicates.',
		de: 'Lege zwei Ergebnisse übereinander, mit oder ohne Duplikate zu entfernen.'
	},
	related: ['select/distinct', 'joins/inner-join']
} satisfies ModuleMetaInput;
