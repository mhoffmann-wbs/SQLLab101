import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Text functions', de: 'Textfunktionen' },
	summary: {
		en: 'Change text with UPPER, SUBSTR, REPLACE and friends, row by row.',
		de: 'Text mit UPPER, SUBSTR, REPLACE und Co. verändern, Zeile für Zeile.'
	},
	related: ['select/expressions-aliases', 'null/coalesce']
} satisfies ModuleMetaInput;
