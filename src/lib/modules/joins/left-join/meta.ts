import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Keep every row with LEFT JOIN', de: 'Jede Zeile behalten mit LEFT JOIN' },
	summary: {
		en: 'LEFT JOIN keeps the rows of the left table that find no partner, and fills the gap with NULL.',
		de: 'LEFT JOIN behält die Zeilen der linken Tabelle, die keinen Partner finden, und füllt die Lücke mit NULL.'
	},
	related: ['joins/inner-join', 'null/is-null']
} satisfies ModuleMetaInput;
