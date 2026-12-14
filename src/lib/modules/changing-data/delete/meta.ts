import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Remove rows with DELETE', de: 'Zeilen entfernen mit DELETE' },
	summary: {
		en: 'DELETE removes the rows WHERE picks. Foreign keys stop you from deleting rows that others still point to.',
		de: 'DELETE entfernt die Zeilen, die WHERE auswählt. Fremdschlüssel verhindern, dass du Zeilen löschst, auf die andere noch zeigen.'
	},
	related: ['changing-data/update', 'subqueries/in-subqueries', 'subqueries/correlated-exists']
} satisfies ModuleMetaInput;
