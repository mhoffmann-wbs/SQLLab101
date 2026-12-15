import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'How an index finds rows: full scan vs B-tree',
		de: 'Wie ein Index Zeilen findet: Full Scan oder B-Baum'
	},
	summary: {
		en: 'Without an index, the database reads every row. A B-tree index jumps to the right rows in a few steps, even in a billion rows.',
		de: 'Ohne Index liest die Datenbank jede Zeile. Ein B-Baum-Index springt in wenigen Schritten zu den richtigen Zeilen, selbst bei einer Milliarde Zeilen.'
	},
	related: ['indexes/explain', 'filtering/where', 'creating-tables/constraints']
} satisfies ModuleMetaInput;
