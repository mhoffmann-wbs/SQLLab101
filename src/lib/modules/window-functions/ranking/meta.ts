import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 20,
	title: {
		en: 'Rankings: ROW_NUMBER, RANK and DENSE_RANK',
		de: 'Ranglisten: ROW_NUMBER, RANK und DENSE_RANK'
	},
	summary: {
		en: 'Number the rows in an order you choose, and see how the three ranking functions treat ties.',
		de: 'Nummeriere die Zeilen in einer Reihenfolge deiner Wahl und sieh, wie die drei Ranking-Funktionen mit Gleichständen umgehen.'
	},
	related: ['window-functions/over-partition', 'filtering/order-by']
} satisfies ModuleMetaInput;
