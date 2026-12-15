import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 30,
	title: {
		en: 'Choosing indexes: which columns deserve one',
		de: 'Indizes wählen: Welche Spalten einen verdienen'
	},
	summary: {
		en: 'Keys get an index for free, foreign keys don’t. Column order in a composite index matters, a function on the column hides it, and every index costs something on each write.',
		de: 'Schlüssel bekommen einen Index geschenkt, Fremdschlüssel nicht. Die Spaltenreihenfolge in einem zusammengesetzten Index zählt, eine Funktion auf der Spalte versteckt ihn, und jeder Index kostet bei jedem Schreiben etwas.'
	},
	related: ['indexes/explain', 'creating-tables/foreign-keys', 'functions/text-functions']
} satisfies ModuleMetaInput;
