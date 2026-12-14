import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 40,
	title: { en: 'The order SQL runs in', de: 'Die Reihenfolge, in der SQL läuft' },
	summary: {
		en: 'FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT: why an alias works in one place and not in another.',
		de: 'FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT: warum ein Alias an einer Stelle funktioniert und an einer anderen nicht.'
	},
	related: ['aggregation/having', 'filtering/order-by']
} satisfies ModuleMetaInput;
