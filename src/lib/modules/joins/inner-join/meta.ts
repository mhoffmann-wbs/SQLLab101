import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: { en: 'Combine tables with JOIN', de: 'Tabellen verbinden mit JOIN' },
	summary: {
		en: 'JOIN puts the rows of two tables side by side wherever the ON condition matches.',
		de: 'JOIN stellt die Zeilen zweier Tabellen nebeneinander, wo die ON-Bedingung passt.'
	},
	related: ['tables/database-schema', 'joins/left-join']
} satisfies ModuleMetaInput;
