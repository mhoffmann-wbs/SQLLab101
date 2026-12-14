import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Dates', de: 'Datumswerte' },
	summary: {
		en: 'Take dates apart, add days and count the days between two dates. Every dialect does it its own way.',
		de: 'Datumswerte zerlegen, Tage addieren und die Tage zwischen zwei Daten zählen. Jeder Dialekt macht es anders.'
	},
	related: ['filtering/in-between-like', 'functions/numbers']
} satisfies ModuleMetaInput;
