import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Combine conditions: AND, OR, NOT', de: 'Bedingungen kombinieren: AND, OR, NOT' },
	summary: {
		en: 'AND needs both conditions, OR needs one, NOT flips the answer. Parentheses decide what belongs together.',
		de: 'AND braucht beide Bedingungen, OR genügt eine, NOT dreht die Antwort um. Klammern legen fest, was zusammengehört.'
	},
	related: ['filtering/where']
} satisfies ModuleMetaInput;
