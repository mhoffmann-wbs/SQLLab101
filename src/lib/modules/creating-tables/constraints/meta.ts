import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'Rules for your data: constraints',
		de: 'Regeln für deine Daten: Constraints'
	},
	summary: {
		en: 'NOT NULL, UNIQUE, CHECK and DEFAULT are rules a table enforces on every row. A row that breaks one is refused.',
		de: 'NOT NULL, UNIQUE, CHECK und DEFAULT sind Regeln, die eine Tabelle für jede Zeile durchsetzt. Eine Zeile, die eine bricht, wird abgelehnt.'
	},
	related: ['creating-tables/create-table', 'changing-data/insert']
} satisfies ModuleMetaInput;
