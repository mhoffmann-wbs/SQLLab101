import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'All or nothing: BEGIN, COMMIT, ROLLBACK',
		de: 'Alles oder nichts: BEGIN, COMMIT, ROLLBACK'
	},
	summary: {
		en: 'A transaction groups statements that belong together: they are saved all at once with COMMIT or not at all with ROLLBACK.',
		de: 'Eine Transaktion fasst Anweisungen zusammen, die zusammengehören: Sie werden mit COMMIT alle auf einmal gespeichert oder mit ROLLBACK gar nicht.'
	},
	related: ['transactions/errors-and-savepoints', 'changing-data/insert', 'changing-data/update']
} satisfies ModuleMetaInput;
