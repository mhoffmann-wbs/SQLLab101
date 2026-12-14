import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Sort the result with ORDER BY', de: 'Ergebnis sortieren mit ORDER BY' },
	summary: {
		en: 'Without ORDER BY the row order is not guaranteed. Sort by one or more keys, and decide where NULL goes.',
		de: 'Ohne ORDER BY ist die Reihenfolge der Zeilen nicht garantiert. Sortiere nach einem oder mehreren Schlüsseln und lege fest, wohin NULL kommt.'
	},
	related: ['filtering/where', 'filtering/in-between-like']
} satisfies ModuleMetaInput;
