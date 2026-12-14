import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'RIGHT and FULL JOIN', de: 'RIGHT und FULL JOIN' },
	summary: {
		en: 'RIGHT JOIN keeps the lonely rows of the right table, FULL JOIN those of both tables.',
		de: 'RIGHT JOIN behält die einsamen Zeilen der rechten Tabelle, FULL JOIN die beider Tabellen.'
	},
	related: ['joins/left-join']
} satisfies ModuleMetaInput;
