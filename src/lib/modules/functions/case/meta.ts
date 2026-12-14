import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Decide with CASE', de: 'Entscheiden mit CASE' },
	summary: {
		en: 'CASE checks conditions in order and returns the value of the first one that is TRUE.',
		de: 'CASE prüft Bedingungen der Reihe nach und liefert den Wert der ersten, die TRUE ist.'
	},
	related: ['filtering/and-or-not', 'null/what-is-null']
} satisfies ModuleMetaInput;
