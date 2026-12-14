import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'Why one big table hurts: redundancy',
		de: 'Warum eine große Tabelle wehtut: Redundanz'
	},
	summary: {
		en: 'Repeated facts get out of step. The update, insert and delete anomalies show it, and splitting the table fixes it.',
		de: 'Wiederholte Fakten laufen auseinander. Änderungs-, Einfüge- und Löschanomalie zeigen es, und das Aufteilen der Tabelle behebt es.'
	},
	related: ['modelling/relationships', 'modelling/normal-forms', 'creating-tables/foreign-keys']
} satisfies ModuleMetaInput;
