import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Lists from a subquery with IN', de: 'Listen aus einer Unterabfrage mit IN' },
	summary: {
		en: 'Let a subquery produce the list for IN, and learn why NOT IN needs care with NULL.',
		de: 'Lass eine Unterabfrage die Liste für IN erzeugen, und lerne, warum NOT IN bei NULL Vorsicht braucht.'
	},
	related: ['filtering/in-between-like', 'null/what-is-null']
} satisfies ModuleMetaInput;
