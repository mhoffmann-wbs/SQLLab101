import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'A query inside a query', de: 'Eine Abfrage in der Abfrage' },
	summary: {
		en: 'Put a complete query in parentheses where one value is expected: the subquery runs first and hands over its result.',
		de: 'Setze eine vollständige Abfrage in Klammern, wo ein Wert erwartet wird: Die Unterabfrage läuft zuerst und liefert ihr Ergebnis.'
	},
	related: ['aggregation/aggregates', 'aggregation/having']
} satisfies ModuleMetaInput;
