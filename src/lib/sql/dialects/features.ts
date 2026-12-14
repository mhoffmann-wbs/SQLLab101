import type { Localized } from '#lib/i18n/langs.ts';
import type { Dialect } from '../types.ts';

/**
 * Where the three dialects differ. Each entry shows the same idea in every dialect plus a short note.
 * Versions in the app: PostgreSQL 19 (PGlite 0.6), SQLite 3.54 (sql.js 1.17). MySQL notes assume 8.0.31+.
 */
export interface DialectFeature {
	title: Localized;
	syntax: Record<Dialect, string>;
	note: Localized;
}

export const features = {
	concat: {
		title: { en: 'Joining strings', de: 'Texte verbinden' },
		syntax: {
			postgres: "name || ' (' || country || ')'",
			sqlite: "name || ' (' || country || ')'",
			mysql: "CONCAT(name, ' (', country, ')')"
		},
		note: {
			en: 'In MySQL, || means OR by default, so use CONCAT(). CONCAT() also works in PostgreSQL and SQLite.',
			de: 'In MySQL bedeutet || standardmäßig OR, nimm dort CONCAT(). CONCAT() funktioniert auch in PostgreSQL und SQLite.'
		}
	},
	caseInsensitiveLike: {
		title: { en: 'Case-insensitive search', de: 'Suche ohne Groß-/Kleinschreibung' },
		syntax: {
			postgres: "title ILIKE '%glass%'",
			sqlite: "title LIKE '%glass%'",
			mysql: "title LIKE '%glass%'"
		},
		note: {
			en: 'LIKE is case-sensitive in PostgreSQL; ILIKE ignores case. In SQLite (for ASCII letters) and MySQL (default collation), LIKE already ignores case.',
			de: 'LIKE unterscheidet in PostgreSQL Groß- und Kleinschreibung, ILIKE nicht. In SQLite (bei ASCII-Buchstaben) und MySQL (Standard-Collation) ignoriert LIKE sie bereits.'
		}
	},
	textEquality: {
		title: {
			en: 'Upper and lower case in comparisons',
			de: 'Groß- und Kleinschreibung beim Vergleichen'
		},
		syntax: {
			postgres: "city = 'berlin'  -- no match for 'Berlin'",
			sqlite: "city = 'berlin'  -- no match for 'Berlin'",
			mysql: "city = 'berlin'  -- matches 'Berlin'"
		},
		note: {
			en: "PostgreSQL and SQLite compare text exactly, so 'berlin' and 'Berlin' are different. MySQL's default collation ignores case (and accents), so they are equal there.",
			de: "PostgreSQL und SQLite vergleichen Text exakt, 'berlin' und 'Berlin' sind also verschieden. Die Standard-Collation von MySQL ignoriert Groß- und Kleinschreibung (und Akzente), dort sind sie gleich."
		}
	},
	integerDivision: {
		title: { en: 'Dividing whole numbers', de: 'Ganze Zahlen teilen' },
		syntax: {
			postgres: '7 / 2  -- 3',
			sqlite: '7 / 2  -- 3',
			mysql: '7 / 2  -- 3.5000'
		},
		note: {
			en: 'PostgreSQL and SQLite cut off the decimals when both numbers are integers. MySQL returns a decimal; use DIV for whole-number division there.',
			de: 'PostgreSQL und SQLite schneiden die Nachkommastellen ab, wenn beide Zahlen ganzzahlig sind. MySQL liefert eine Dezimalzahl; ganzzahlig teilst du dort mit DIV.'
		}
	},
	quoteIdentifier: {
		title: { en: 'Quoting names', de: 'Namen in Anführungszeichen' },
		syntax: {
			postgres: 'SELECT "order" FROM t',
			sqlite: 'SELECT "order" FROM t',
			mysql: 'SELECT `order` FROM t'
		},
		note: {
			en: 'Double quotes mark a column or table name in PostgreSQL and SQLite. MySQL uses backticks. Single quotes are always for text values.',
			de: 'Doppelte Anführungszeichen kennzeichnen in PostgreSQL und SQLite einen Spalten- oder Tabellennamen. MySQL nutzt Backticks. Einfache Anführungszeichen sind immer für Textwerte.'
		}
	},
	autoId: {
		title: { en: 'Automatic IDs', de: 'Automatische IDs' },
		syntax: {
			postgres: 'id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY',
			sqlite: 'id INTEGER PRIMARY KEY',
			mysql: 'id INT AUTO_INCREMENT PRIMARY KEY'
		},
		note: {
			en: 'Each dialect has its own way to number new rows. In SQLite, any INTEGER PRIMARY KEY column gets numbered automatically.',
			de: 'Jeder Dialekt nummeriert neue Zeilen auf seine Weise. In SQLite wird jede Spalte INTEGER PRIMARY KEY automatisch nummeriert.'
		}
	},
	booleans: {
		title: { en: 'True and false', de: 'Wahr und falsch' },
		syntax: {
			postgres: 'in_stock BOOLEAN  -- true / false',
			sqlite: 'in_stock BOOLEAN  -- stored as 1 / 0',
			mysql: 'in_stock BOOLEAN  -- TINYINT(1): 1 / 0'
		},
		note: {
			en: 'Only PostgreSQL has a real boolean type. SQLite and MySQL accept TRUE and FALSE but store them as 1 and 0.',
			de: 'Nur PostgreSQL hat einen echten Wahrheitswert-Typ. SQLite und MySQL akzeptieren TRUE und FALSE, speichern aber 1 und 0.'
		}
	},
	currentDate: {
		title: { en: "Today's date", de: 'Das heutige Datum' },
		syntax: {
			postgres: 'CURRENT_DATE',
			sqlite: "date('now')",
			mysql: 'CURDATE()'
		},
		note: {
			en: "CURRENT_DATE works in all three. SQLite returns it as text such as '2024-05-01' because it has no date type.",
			de: "CURRENT_DATE funktioniert in allen dreien. SQLite liefert es als Text wie '2024-05-01', weil es keinen Datumstyp hat."
		}
	},
	extractYear: {
		title: { en: 'Year of a date', de: 'Jahr eines Datums' },
		syntax: {
			postgres: 'EXTRACT(YEAR FROM ordered_on)',
			sqlite: "CAST(strftime('%Y', ordered_on) AS INTEGER)",
			mysql: 'YEAR(ordered_on)'
		},
		note: {
			en: 'SQLite has no EXTRACT. strftime() returns text, so cast it if you want to calculate with it. MySQL also understands EXTRACT.',
			de: 'SQLite kennt kein EXTRACT. strftime() liefert Text, also wandle ihn um, wenn du damit rechnen willst. MySQL versteht auch EXTRACT.'
		}
	},
	addDays: {
		title: { en: 'Adding days to a date', de: 'Tage zu einem Datum addieren' },
		syntax: {
			postgres: "ordered_on + INTERVAL '7 days'",
			sqlite: "date(ordered_on, '+7 days')",
			mysql: 'DATE_ADD(ordered_on, INTERVAL 7 DAY)'
		},
		note: {
			en: 'Date arithmetic is one of the biggest differences between dialects. In PostgreSQL, date + 7 also works.',
			de: 'Rechnen mit Datumswerten ist einer der größten Unterschiede zwischen den Dialekten. In PostgreSQL geht auch datum + 7.'
		}
	},
	stringAgg: {
		title: { en: 'Combining texts of a group', de: 'Texte einer Gruppe zusammenfassen' },
		syntax: {
			postgres: "STRING_AGG(title, ', ')",
			sqlite: "GROUP_CONCAT(title, ', ')",
			mysql: "GROUP_CONCAT(title SEPARATOR ', ')"
		},
		note: {
			en: 'Newer SQLite versions also accept STRING_AGG. MySQL writes the separator with the keyword SEPARATOR.',
			de: 'Neuere SQLite-Versionen akzeptieren auch STRING_AGG. MySQL schreibt das Trennzeichen mit dem Schlüsselwort SEPARATOR.'
		}
	},
	nullOrder: {
		title: { en: 'Where NULLs go when sorting', de: 'Wohin NULL-Werte beim Sortieren kommen' },
		syntax: {
			postgres: 'ORDER BY price DESC  -- NULL first',
			sqlite: 'ORDER BY price DESC  -- NULL last',
			mysql: 'ORDER BY price DESC  -- NULL last'
		},
		note: {
			en: 'PostgreSQL sorts NULL as if it were larger than every value; SQLite and MySQL as if it were smaller. In PostgreSQL and SQLite you can decide yourself with NULLS FIRST or NULLS LAST.',
			de: 'PostgreSQL sortiert NULL, als wäre es größer als jeder Wert, SQLite und MySQL, als wäre es kleiner. In PostgreSQL und SQLite legst du es mit NULLS FIRST oder NULLS LAST selbst fest.'
		}
	},
	nullSafeEqual: {
		title: { en: 'Comparing with NULL as a value', de: 'Vergleichen mit NULL als Wert' },
		syntax: {
			postgres: "city IS DISTINCT FROM 'Berlin'",
			sqlite: "city IS DISTINCT FROM 'Berlin'",
			mysql: "NOT (city <=> 'Berlin')"
		},
		note: {
			en: 'IS DISTINCT FROM works like <>, but treats NULL as an ordinary value: it gives TRUE or FALSE, never NULL. SQLite also lets you write IS NOT. MySQL has the operator <=> for "equal, NULL included" instead.',
			de: 'IS DISTINCT FROM funktioniert wie <>, behandelt NULL aber wie einen normalen Wert: Das Ergebnis ist TRUE oder FALSE, nie NULL. SQLite erlaubt auch IS NOT. MySQL hat stattdessen den Operator <=> für „gleich, NULL eingeschlossen“.'
		}
	},
	concatNull: {
		title: { en: 'CONCAT and NULL', de: 'CONCAT und NULL' },
		syntax: {
			postgres: "CONCAT('Paris', NULL)  -- 'Paris'",
			sqlite: "CONCAT('Paris', NULL)  -- 'Paris'",
			mysql: "CONCAT('Paris', NULL)  -- NULL"
		},
		note: {
			en: 'With ||, one NULL makes the whole text NULL in PostgreSQL and SQLite. CONCAT() skips NULLs there. In MySQL, CONCAT() returns NULL as soon as one part is NULL.',
			de: 'Mit || macht ein einziges NULL in PostgreSQL und SQLite den ganzen Text zu NULL. CONCAT() überspringt NULL dort. In MySQL liefert CONCAT() NULL, sobald ein Teil NULL ist.'
		}
	},
	fullJoin: {
		title: { en: 'FULL OUTER JOIN', de: 'FULL OUTER JOIN' },
		syntax: {
			postgres: 'a FULL OUTER JOIN b ON …',
			sqlite: 'a FULL OUTER JOIN b ON …',
			mysql: 'a LEFT JOIN b ON … UNION a RIGHT JOIN b ON …'
		},
		note: {
			en: 'MySQL has no FULL OUTER JOIN. You combine a LEFT and a RIGHT JOIN with UNION instead. SQLite supports it since version 3.39.',
			de: 'MySQL kennt kein FULL OUTER JOIN. Stattdessen verbindest du einen LEFT und einen RIGHT JOIN mit UNION. SQLite kann es seit Version 3.39.'
		}
	},
	upsert: {
		title: { en: 'Insert or update (upsert)', de: 'Einfügen oder aktualisieren (Upsert)' },
		syntax: {
			postgres: 'INSERT … ON CONFLICT (id) DO UPDATE SET stock = EXCLUDED.stock',
			sqlite: 'INSERT … ON CONFLICT (id) DO UPDATE SET stock = excluded.stock',
			mysql: 'INSERT … AS new ON DUPLICATE KEY UPDATE stock = new.stock'
		},
		note: {
			en: 'PostgreSQL and SQLite share the ON CONFLICT syntax. MySQL uses ON DUPLICATE KEY UPDATE.',
			de: 'PostgreSQL und SQLite teilen sich die Syntax ON CONFLICT. MySQL nutzt ON DUPLICATE KEY UPDATE.'
		}
	}
} satisfies Record<string, DialectFeature>;

export type FeatureId = keyof typeof features;
