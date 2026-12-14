import type { ModuleMetaInput } from '#lib/modules/registry.ts';

export default {
	order: 10,
	title: {
		en: 'How tables relate: one-to-many and many-to-many',
		de: 'Wie Tabellen zusammenhängen: eins-zu-viele und viele-zu-viele'
	},
	summary: {
		en: 'The foreign key sits on the many side. A many-to-many relationship needs a third table in between.',
		de: 'Der Fremdschlüssel steht auf der Viele-Seite. Eine viele-zu-viele-Beziehung braucht eine dritte Tabelle dazwischen.'
	},
	related: ['creating-tables/foreign-keys', 'modelling/redundancy']
} satisfies ModuleMetaInput;
