import type en from './en';

export default {
	'site.title': 'SQLLab101',
	'site.tagline': 'SQL zum Zuschauen und Ausprobieren',
	'site.intro':
		'Sieh Schritt für Schritt, was eine Abfrage mit deinen Tabellen macht, und schreibe dann eigenes SQL, das direkt im Browser läuft, in PostgreSQL oder SQLite.',
	'nav.home': 'Start',
	'nav.menu': 'Menü',
	'nav.chapters': 'Kapitel',
	'nav.language': 'Sprache',
	'nav.prev': 'Zurück',
	'nav.next': 'Weiter',
	'nav.showModules': 'Module in {chapter}',
	'theme.toggle': 'Farbschema wechseln',
	'chapter.label': 'Kapitel {n}',
	'chapter.modules': 'Module',
	'chapter.comingSoon': 'Folgt bald',
	'chapter.count': '{n} Module',
	'chapter.countOne': '1 Modul',
	'module.tryThis': 'Probier es aus',
	'module.content': 'Interaktive Erklärung',
	'module.related': 'Verwandte Module',
	'controls.play': 'Abspielen',
	'controls.pause': 'Pause',
	'controls.step': 'Schritt',
	'controls.reset': 'Zurücksetzen',
	'controls.newSeed': 'Neuer Zufallslauf',
	'notFound.title': 'Seite nicht gefunden',
	'notFound.back': 'Zurück zur Startseite'
} satisfies Record<keyof typeof en, string>;
