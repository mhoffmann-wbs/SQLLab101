import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Sort, limit and mix set operations', de: 'Sortieren, begrenzen und kombinieren' },
	summary: {
		en: 'ORDER BY and LIMIT apply to the whole combined result. Chain several queries, and rebuild a FULL JOIN for MySQL.',
		de: 'ORDER BY und LIMIT gelten für das ganze kombinierte Ergebnis. Verkette mehrere Abfragen und baue einen FULL JOIN für MySQL nach.'
	},
	related: ['set-operations/union', 'joins/right-full-join']
} satisfies ModuleMetaInput;
