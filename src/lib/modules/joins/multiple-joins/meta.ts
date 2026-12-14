import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 50,
	title: { en: 'Joining several tables', de: 'Mehrere Tabellen verbinden' },
	summary: {
		en: 'Follow the foreign keys from table to table: orders to their items to the books.',
		de: 'Den Fremdschlüsseln von Tabelle zu Tabelle folgen: von Bestellungen zu ihren Posten zu den Büchern.'
	},
	related: ['joins/inner-join', 'aggregation/group-by']
} satisfies ModuleMetaInput;
