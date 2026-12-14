import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Shortcuts: IN, BETWEEN, LIKE', de: 'Abkürzungen: IN, BETWEEN, LIKE' },
	summary: {
		en: 'Test a list of values, a range or a text pattern without writing a long chain of conditions.',
		de: 'Prüfe eine Werteliste, einen Bereich oder ein Textmuster, ohne eine lange Kette von Bedingungen zu schreiben.'
	},
	related: ['filtering/where', 'filtering/and-or-not']
} satisfies ModuleMetaInput;
