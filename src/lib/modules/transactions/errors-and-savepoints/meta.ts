import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'When a statement fails: errors and savepoints',
		de: 'Wenn eine Anweisung scheitert: Fehler und Sicherungspunkte'
	},
	summary: {
		en: 'An error inside a transaction: PostgreSQL gives up the whole transaction, SQLite and MySQL only the statement. SAVEPOINT lets you undo part of a transaction.',
		de: 'Ein Fehler in einer Transaktion: PostgreSQL gibt die ganze Transaktion auf, SQLite und MySQL nur die Anweisung. Mit SAVEPOINT machst du einen Teil einer Transaktion rückgängig.'
	},
	related: [
		'transactions/begin-commit-rollback',
		'transactions/two-sessions',
		'creating-tables/constraints'
	]
} satisfies ModuleMetaInput;
