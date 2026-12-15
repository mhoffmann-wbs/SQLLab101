import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'Two sessions at once: isolation and locks',
		de: 'Zwei Sitzungen gleichzeitig: Isolation und Sperren'
	},
	summary: {
		en: 'Many sessions use a database at the same time. What one sees of another’s changes, who has to wait, and how an update gets lost.',
		de: 'Viele Sitzungen nutzen eine Datenbank gleichzeitig. Was die eine von den Änderungen der anderen sieht, wer warten muss und wie ein Update verloren geht.'
	},
	related: [
		'transactions/begin-commit-rollback',
		'transactions/errors-and-savepoints',
		'changing-data/update'
	]
} satisfies ModuleMetaInput;
