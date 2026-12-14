import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'A database is many tables', de: 'Eine Datenbank besteht aus vielen Tabellen' },
	summary: {
		en: 'Primary keys identify rows, foreign keys point from one table to another.',
		de: 'Primärschlüssel kennzeichnen Zeilen, Fremdschlüssel zeigen von einer Tabelle auf eine andere.'
	},
	related: ['tables/what-is-a-table', 'tables/data-types']
} satisfies ModuleMetaInput;
