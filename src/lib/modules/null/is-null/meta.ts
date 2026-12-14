import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Find NULLs with IS NULL', de: 'NULL finden mit IS NULL' },
	summary: {
		en: 'IS NULL and IS NOT NULL are the only tests that give a clear TRUE or FALSE for missing values.',
		de: 'IS NULL und IS NOT NULL sind die einzigen Tests, die bei fehlenden Werten ein klares TRUE oder FALSE liefern.'
	},
	related: ['null/what-is-null', 'filtering/in-between-like']
} satisfies ModuleMetaInput;
