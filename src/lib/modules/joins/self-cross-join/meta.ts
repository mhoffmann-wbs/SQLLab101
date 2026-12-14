import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'Self join and CROSS JOIN', de: 'Self Join und CROSS JOIN' },
	summary: {
		en: 'Join a table with itself to follow a reference inside it, or pair every row with every row.',
		de: 'Eine Tabelle mit sich selbst verbinden, um einem Verweis darin zu folgen, oder jede Zeile mit jeder kombinieren.'
	},
	related: ['joins/left-join']
} satisfies ModuleMetaInput;
