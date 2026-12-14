import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: { en: 'Change rows with UPDATE', de: 'Zeilen ändern mit UPDATE' },
	summary: {
		en: 'UPDATE sets new values in the rows WHERE picks. Without WHERE it changes every row.',
		de: 'UPDATE setzt neue Werte in den Zeilen, die WHERE auswählt. Ohne WHERE ändert es jede Zeile.'
	},
	related: ['filtering/where', 'subqueries/in-subqueries']
} satisfies ModuleMetaInput;
