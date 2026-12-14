import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'NULL: the unknown value', de: 'NULL: der unbekannte Wert' },
	summary: {
		en: 'NULL means "unknown". Any comparison with it is unknown too, so WHERE drops the row.',
		de: 'NULL heißt „unbekannt“. Jeder Vergleich damit ist ebenfalls unbekannt, also verwirft WHERE die Zeile.'
	},
	related: ['filtering/where', 'filtering/and-or-not']
} satisfies ModuleMetaInput;
