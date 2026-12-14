import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: { en: 'Normal forms', de: 'Normalformen' },
	summary: {
		en: 'Three rules of thumb for a tidy design: one value per cell, the whole key, nothing but the key. And when it is fine to stop.',
		de: 'Drei Faustregeln für ein sauberes Design: ein Wert pro Zelle, der ganze Schlüssel, nichts als der Schlüssel. Und wann du aufhören darfst.'
	},
	related: ['modelling/relationships', 'modelling/redundancy']
} satisfies ModuleMetaInput;
