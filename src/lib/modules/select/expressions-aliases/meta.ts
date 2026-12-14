import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Calculate and rename', de: 'Rechnen und umbenennen' },
	summary: {
		en: 'Compute new columns from existing ones and give them a name with AS.',
		de: 'Berechne neue Spalten aus vorhandenen und gib ihnen mit AS einen Namen.'
	},
	related: ['select/select-columns', 'filtering/where']
} satisfies ModuleMetaInput;
