import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: {
		en: 'Look at the previous row: LAG and LEAD',
		de: 'Die Zeile davor: LAG und LEAD'
	},
	summary: {
		en: 'LAG and LEAD read a value from the previous or next row, so you can compare a row with its neighbour.',
		de: 'LAG und LEAD lesen einen Wert aus der vorigen oder nächsten Zeile, so vergleichst du eine Zeile mit ihrer Nachbarin.'
	},
	related: ['window-functions/running-totals', 'functions/dates']
} satisfies ModuleMetaInput;
