import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Take a few rows with LIMIT', de: 'Wenige Zeilen holen mit LIMIT' },
	summary: {
		en: 'LIMIT keeps the first n rows of the result; OFFSET skips some first.',
		de: 'LIMIT behält die ersten n Zeilen des Ergebnisses; OFFSET überspringt vorher einige.'
	},
	related: ['select/select-columns', 'select/distinct']
} satisfies ModuleMetaInput;
