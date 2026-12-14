import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Keep rows with WHERE', de: 'Zeilen filtern mit WHERE' },
	summary: {
		en: 'WHERE tests every row and keeps only those where the condition is TRUE.',
		de: 'WHERE prüft jede Zeile und behält nur die, bei denen die Bedingung TRUE ergibt.'
	}
} satisfies ModuleMetaInput;
