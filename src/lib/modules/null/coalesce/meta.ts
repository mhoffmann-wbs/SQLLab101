import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Replace NULL with COALESCE', de: 'NULL ersetzen mit COALESCE' },
	summary: {
		en: 'NULL spreads through calculations. COALESCE puts a value of your choice in its place.',
		de: 'NULL breitet sich in Berechnungen aus. COALESCE setzt einen Wert deiner Wahl an seine Stelle.'
	},
	related: ['null/is-null', 'select/expressions-aliases']
} satisfies ModuleMetaInput;
