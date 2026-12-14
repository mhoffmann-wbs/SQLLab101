import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Choose columns', de: 'Spalten auswählen' },
	summary: {
		en: 'SELECT names the columns you want, in the order you want them. * means all of them.',
		de: 'SELECT nennt die Spalten, die du willst, in der gewünschten Reihenfolge. * steht für alle.'
	},
	related: ['tables/what-is-a-table', 'select/expressions-aliases']
} satisfies ModuleMetaInput;
