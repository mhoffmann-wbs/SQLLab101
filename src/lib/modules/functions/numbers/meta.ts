import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Numbers, rounding and CAST', de: 'Zahlen, Runden und CAST' },
	summary: {
		en: 'Round, divide and convert numbers, and see where the dialects calculate differently.',
		de: 'Runden, teilen und Zahlen umwandeln, und sehen, wo die Dialekte anders rechnen.'
	},
	related: ['select/expressions-aliases', 'functions/text-functions']
} satisfies ModuleMetaInput;
