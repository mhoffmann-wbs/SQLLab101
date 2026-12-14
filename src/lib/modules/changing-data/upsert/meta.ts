import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: {
		en: 'Insert or update: upsert',
		de: 'Einfügen oder aktualisieren: Upsert'
	},
	summary: {
		en: 'When the key already exists, a plain INSERT fails. ON CONFLICT (MySQL: ON DUPLICATE KEY) updates the row instead, or skips it.',
		de: 'Existiert der Schlüssel schon, schlägt ein einfaches INSERT fehl. ON CONFLICT (MySQL: ON DUPLICATE KEY) aktualisiert die Zeile stattdessen oder überspringt sie.'
	},
	related: ['changing-data/insert', 'changing-data/update']
} satisfies ModuleMetaInput;
