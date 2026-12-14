import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Remove duplicates with DISTINCT', de: 'Duplikate entfernen mit DISTINCT' },
	summary: {
		en: 'DISTINCT keeps each different result row only once.',
		de: 'DISTINCT behält jede verschiedene Ergebniszeile nur einmal.'
	},
	related: ['select/select-columns', 'filtering/where']
} satisfies ModuleMetaInput;
