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
			postgres: 'ordered_on + 7',
			sqlite: "date(ordered_on, '+7 days')",
			mysql: 'DATE_ADD(ordered_on, INTERVAL 7 DAY)'
		},
		note: {
			en: "Date arithmetic is one of the biggest differences between dialects. In PostgreSQL, a date + 7 is a date 7 days later; + INTERVAL '7 days' gives a timestamp instead. In SQLite, ordered_on + 7 doesn't fail: it reads the text '2024-01-05' as the number 2024 and gives 2031.",
			de: "Rechnen mit Datumswerten ist einer der größten Unterschiede zwischen den Dialekten. In PostgreSQL ist ein Datum + 7 das Datum 7 Tage später; + INTERVAL '7 days' liefert stattdessen einen Zeitstempel. In SQLite schlägt ordered_on + 7 nicht fehl: Es liest den Text '2024-01-05' als die Zahl 2024 und liefert 2031."
		}
	},
	dateDiff: {
		title: { en: 'Days between two dates', de: 'Tage zwischen zwei Datumswerten' },
		syntax: {
			postgres: "DATE '2025-01-01' - joined_on",
			sqlite: "julianday('2025-01-01') - julianday(joined_on)",
			mysql: "DATEDIFF('2025-01-01', joined_on)"
		},
		note: {
			en: 'In PostgreSQL, one date minus another is the number of days between them. SQLite turns both into day numbers with julianday() (the result is a decimal number). MySQL has DATEDIFF().',
			de: 'In PostgreSQL ergibt ein Datum minus ein anderes die Anzahl der Tage dazwischen. SQLite macht aus beiden mit julianday() Tageszahlen (das Ergebnis ist eine Dezimalzahl). MySQL hat DATEDIFF().'
		}
	},
	castInt: {
		title: {
			en: 'Turning a decimal into a whole number',
			de: 'Eine Dezimalzahl in eine ganze Zahl umwandeln'
		},
		syntax: {
			postgres: 'CAST(14.90 AS INTEGER)  -- 15',
			sqlite: 'CAST(14.90 AS INTEGER)  -- 14',
			mysql: 'CAST(14.90 AS SIGNED)  -- 15'
		},
		note: {
			en: 'PostgreSQL and MySQL round to the nearest whole number. SQLite cuts the decimals off. MySQL writes SIGNED instead of INTEGER in CAST.',
			de: 'PostgreSQL und MySQL runden auf die nächste ganze Zahl. SQLite schneidet die Nachkommastellen ab. MySQL schreibt in CAST SIGNED statt INTEGER.'
		}
	},
	roundFloat: {
		title: { en: 'Rounding exact and binary numbers', de: 'Exakte und binäre Zahlen runden' },
		syntax: {
			postgres: 'ROUND(22.50 * 1.19, 2)  -- 26.78',
			sqlite: 'ROUND(22.50 * 1.19, 2)  -- 26.77',
			mysql: 'ROUND(22.50 * 1.19, 2)  -- 26.78'
		},
		note: {
			en: 'PostgreSQL and MySQL calculate with exact decimals: 26.775 rounds up. SQLite uses binary floating point numbers, where the result is 26.77499999…, so it rounds down.',
			de: 'PostgreSQL und MySQL rechnen mit exakten Dezimalzahlen: 26,775 wird aufgerundet. SQLite nutzt binäre Gleitkommazahlen, bei denen 26,77499999… herauskommt, also wird abgerundet.'
		}
	},
	textLength: {
		title: { en: 'Length of a text', de: 'Länge eines Textes' },
		syntax: {
			postgres: "LENGTH('Müller')  -- 6",
			sqlite: "LENGTH('Müller')  -- 6",
			mysql: "CHAR_LENGTH('Müller')  -- 6"
		},
		note: {
			en: 'In MySQL, LENGTH() counts bytes, so a ü counts twice (LENGTH gives 7). CHAR_LENGTH() counts characters there.',
			de: 'In MySQL zählt LENGTH() Bytes, ein ü zählt also doppelt (LENGTH ergibt 7). CHAR_LENGTH() zählt dort Zeichen.'
		}
	},
	leftChars: {
		title: { en: 'The first characters of a text', de: 'Die ersten Zeichen eines Textes' },
		syntax: {
			postgres: 'LEFT(title, 5)',
			sqlite: 'SUBSTR(title, 1, 5)',
			mysql: 'LEFT(title, 5)'
		},
		note: {
			en: 'SQLite has no LEFT() or RIGHT(). SUBSTR(text, start, length) works in all three dialects.',
			de: 'SQLite kennt weder LEFT() noch RIGHT(). SUBSTR(text, start, länge) funktioniert in allen drei Dialekten.'
		}
	},
	bareColumns: {
		title: { en: 'Columns that are not grouped', de: 'Spalten, die nicht gruppiert sind' },
		syntax: {
			postgres: 'SELECT category_id, title … GROUP BY category_id  -- error',
			sqlite: 'SELECT category_id, title … GROUP BY category_id  -- one title per group',
			mysql: 'SELECT category_id, title … GROUP BY category_id  -- error'
		},
		note: {
			en: 'A group has many titles, so which one should SQL show? PostgreSQL and MySQL refuse. SQLite takes the title from one row of the group, without saying which. Grouping by a primary key makes the other columns of that table allowed in PostgreSQL and MySQL.',
			de: 'Eine Gruppe hat viele Titel, welchen soll SQL zeigen? PostgreSQL und MySQL lehnen ab. SQLite nimmt den Titel aus irgendeiner Zeile der Gruppe, ohne zu sagen, aus welcher. Gruppierst du nach einem Primärschlüssel, sind in PostgreSQL und MySQL auch die anderen Spalten dieser Tabelle erlaubt.'
		}
	},
	aliasInHaving: {
		title: { en: 'Aliases in HAVING', de: 'Aliasse in HAVING' },
		syntax: {
			postgres: 'HAVING COUNT(*) >= 3',
			sqlite: 'HAVING n >= 3',
			mysql: 'HAVING n >= 3'
		},
		note: {
			en: 'HAVING runs before SELECT, so in PostgreSQL the alias n does not exist yet; repeat the aggregate. SQLite and MySQL accept the alias. Repeating the aggregate works everywhere.',
			de: 'HAVING läuft vor SELECT, deshalb gibt es den Alias n in PostgreSQL noch nicht; wiederhole das Aggregat. SQLite und MySQL akzeptieren den Alias. Das Aggregat zu wiederholen funktioniert überall.'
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
	scalarSubqueryRows: {
		title: {
			en: 'A subquery as a value returns several rows',
			de: 'Unterabfrage als Wert liefert mehrere Zeilen'
		},
		syntax: {
			postgres: 'WHERE price = (SELECT price FROM books WHERE stock = 0)  -- error',
			sqlite: 'WHERE price = (SELECT price FROM books WHERE stock = 0)  -- first row',
			mysql: 'WHERE price = (SELECT price FROM books WHERE stock = 0)  -- error'
		},
		note: {
			en: 'A subquery used as one value must give at most one row. PostgreSQL and MySQL report an error otherwise; SQLite quietly takes the first row, so a mistake can go unnoticed. Use IN for a list.',
			de: 'Eine Unterabfrage, die als ein Wert dient, darf höchstens eine Zeile liefern. PostgreSQL und MySQL melden sonst einen Fehler; SQLite nimmt stillschweigend die erste Zeile, ein Fehler bleibt so leicht unbemerkt. Für eine Liste nimm IN.'
		}
	},
	derivedAlias: {
		title: { en: 'Name for a subquery in FROM', de: 'Name für eine Unterabfrage in FROM' },
		syntax: {
			postgres: 'FROM (SELECT …) AS t  -- the name is optional',
			sqlite: 'FROM (SELECT …) AS t  -- the name is optional',
			mysql: 'FROM (SELECT …) AS t  -- the name is required'
		},
		note: {
			en: 'MySQL requires a name (alias) for every subquery in FROM. PostgreSQL (since version 16) and SQLite allow leaving it out. Always giving one works everywhere.',
			de: 'MySQL verlangt für jede Unterabfrage in FROM einen Namen (Alias). PostgreSQL (seit Version 16) und SQLite erlauben, ihn wegzulassen. Wer immer einen vergibt, ist überall richtig.'
		}
	},
	inSubqueryLimit: {
		title: { en: 'LIMIT inside IN (SELECT …)', de: 'LIMIT in IN (SELECT …)' },
		syntax: {
			postgres: 'WHERE id IN (SELECT book_id FROM order_items LIMIT 3)',
			sqlite: 'WHERE id IN (SELECT book_id FROM order_items LIMIT 3)',
			mysql: 'WHERE id IN (SELECT book_id FROM (SELECT book_id FROM order_items LIMIT 3) AS t)'
		},
		note: {
			en: 'MySQL refuses LIMIT in a subquery after IN. Wrapping the limited query in a derived table works around it.',
			de: 'MySQL lehnt LIMIT in einer Unterabfrage nach IN ab. Packst du die begrenzte Abfrage in eine abgeleitete Tabelle, geht es.'
		}
	},
	setOpPrecedence: {
		title: { en: 'UNION and INTERSECT in one query', de: 'UNION und INTERSECT in einer Abfrage' },
		syntax: {
			postgres: 'a UNION b INTERSECT c  -- a UNION (b INTERSECT c)',
			sqlite: 'a UNION b INTERSECT c  -- (a UNION b) INTERSECT c',
			mysql: 'a UNION b INTERSECT c  -- a UNION (b INTERSECT c)'
		},
		note: {
			en: 'PostgreSQL and MySQL do INTERSECT first, like × before +. SQLite simply goes from left to right. The same query can give different results.',
			de: 'PostgreSQL und MySQL rechnen INTERSECT zuerst, wie Punkt vor Strich. SQLite geht einfach von links nach rechts. Dieselbe Abfrage kann so verschiedene Ergebnisse liefern.'
		}
	},
	setOpAll: {
		title: { en: 'INTERSECT ALL and EXCEPT ALL', de: 'INTERSECT ALL und EXCEPT ALL' },
		syntax: {
			postgres: 'a EXCEPT ALL b',
			sqlite: '-- only UNION ALL; no INTERSECT ALL / EXCEPT ALL',
			mysql: 'a EXCEPT ALL b'
		},
		note: {
			en: 'With ALL, duplicates count. PostgreSQL and MySQL (since 8.0.31) have it for all three operators; SQLite only has UNION ALL.',
			de: 'Mit ALL zählen Duplikate mit. PostgreSQL und MySQL (seit 8.0.31) kennen das für alle drei Operatoren; SQLite nur UNION ALL.'
		}
	},
	unionTypes: {
		title: { en: 'Mixing types in UNION', de: 'Typen mischen bei UNION' },
		syntax: {
			postgres: 'SELECT name … UNION SELECT born_year …  -- error',
			sqlite: 'SELECT name … UNION SELECT born_year …  -- works',
			mysql: 'SELECT name … UNION SELECT born_year …  -- works'
		},
		note: {
			en: 'PostgreSQL wants the same kind of value in each column of a UNION: text with text, numbers with numbers. SQLite and MySQL accept a mix. Cast if you really mean it: CAST(born_year AS TEXT).',
			de: 'PostgreSQL will in jeder Spalte eines UNION dieselbe Art von Wert: Text zu Text, Zahl zu Zahl. SQLite und MySQL akzeptieren eine Mischung. Wenn du es wirklich willst, wandle um: CAST(born_year AS TEXT).'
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
	},
	returning: {
		title: {
			en: 'Get the changed rows back (RETURNING)',
			de: 'Geänderte Zeilen zurückbekommen (RETURNING)'
		},
		syntax: {
			postgres: 'UPDATE books SET stock = 0 WHERE id = 3 RETURNING id, title',
			sqlite: 'UPDATE books SET stock = 0 WHERE id = 3 RETURNING id, title',
			mysql: '(no RETURNING: run a SELECT afterwards)'
		},
		note: {
			en: 'PostgreSQL and SQLite can return the rows an INSERT, UPDATE or DELETE touched. MySQL has no RETURNING.',
			de: 'PostgreSQL und SQLite können die Zeilen zurückgeben, die ein INSERT, UPDATE oder DELETE berührt hat. MySQL kennt kein RETURNING.'
		}
	},
	updateFrom: {
		title: {
			en: 'Update with values from another table',
			de: 'Mit Werten aus einer anderen Tabelle aktualisieren'
		},
		syntax: {
			postgres:
				'UPDATE books SET stock = stock + d.quantity FROM deliveries d WHERE d.book_id = books.id',
			sqlite:
				'UPDATE books SET stock = stock + d.quantity FROM deliveries d WHERE d.book_id = books.id',
			mysql: 'UPDATE books JOIN deliveries d ON d.book_id = books.id SET stock = stock + d.quantity'
		},
		note: {
			en: 'PostgreSQL and SQLite name the other table in a FROM after SET. MySQL joins it right after UPDATE, before SET. A subquery in SET works in all three.',
			de: 'PostgreSQL und SQLite nennen die andere Tabelle in einem FROM nach SET. MySQL verbindet sie direkt nach UPDATE, vor SET. Eine Unterabfrage in SET funktioniert in allen dreien.'
		}
	},
	updateCount: {
		title: { en: 'Rows reported by UPDATE', de: 'Von UPDATE gemeldete Zeilen' },
		syntax: {
			postgres: 'UPDATE 3  (every row WHERE found)',
			sqlite: '3 rows changed  (every row WHERE found)',
			mysql: 'Rows matched: 3  Changed: 1  (only rows whose values change)'
		},
		note: {
			en: 'If a row gets the value it already has, PostgreSQL and SQLite still count it. MySQL counts only rows whose values really change.',
			de: 'Bekommt eine Zeile den Wert, den sie schon hat, zählen PostgreSQL und SQLite sie trotzdem. MySQL zählt nur Zeilen, deren Werte sich wirklich ändern.'
		}
	},
	typeCheck: {
		title: {
			en: 'A value that doesn’t fit the column',
			de: 'Ein Wert, der nicht zur Spalte passt'
		},
		syntax: {
			postgres: "UPDATE books SET stock = 'many'  → error",
			sqlite: "UPDATE books SET stock = 'many'  → stores the text 'many'",
			mysql: "UPDATE books SET stock = 'many'  → error (strict mode)"
		},
		note: {
			en: 'PostgreSQL and MySQL reject a value that can’t be converted to the column type, and round numbers to the column’s decimals. SQLite stores the value as it is.',
			de: 'PostgreSQL und MySQL lehnen einen Wert ab, der sich nicht in den Spaltentyp umwandeln lässt, und runden Zahlen auf die Nachkommastellen der Spalte. SQLite speichert den Wert so, wie er ist.'
		}
	},
	typeNames: {
		title: { en: 'Column types', de: 'Spaltentypen' },
		syntax: {
			postgres: 'CREATE TABLE t (a WIDGET)  → error: type "widget" does not exist',
			sqlite: 'CREATE TABLE t (a WIDGET)  → works; WIDGET only sets an affinity',
			mysql: 'CREATE TABLE t (a WIDGET)  → syntax error'
		},
		note: {
			en: 'PostgreSQL and MySQL know a fixed list of types. SQLite accepts any type name and uses it only as a hint (its “affinity”); a column can hold values of any type, unless the table is declared STRICT.',
			de: 'PostgreSQL und MySQL kennen eine feste Liste von Typen. SQLite akzeptiert jeden Typnamen und nutzt ihn nur als Hinweis (seine „Affinität“); eine Spalte kann Werte jedes Typs enthalten, außer die Tabelle ist als STRICT deklariert.'
		}
	},
	varcharLength: {
		title: { en: 'VARCHAR(n) and too long text', de: 'VARCHAR(n) und zu langer Text' },
		syntax: {
			postgres: "INSERT 'abcd' into VARCHAR(3)  → error: value too long",
			sqlite: "INSERT 'abcd' into VARCHAR(3)  → stores 'abcd'",
			mysql: "INSERT 'abcd' into VARCHAR(3)  → error: Data too long (strict mode)"
		},
		note: {
			en: 'PostgreSQL and MySQL reject text longer than VARCHAR(n) allows. SQLite ignores the length.',
			de: 'PostgreSQL und MySQL lehnen Text ab, der länger ist, als VARCHAR(n) erlaubt. SQLite ignoriert die Länge.'
		}
	},
	inlineReferences: {
		title: { en: 'REFERENCES next to a column', de: 'REFERENCES direkt an der Spalte' },
		syntax: {
			postgres: 'book_id INTEGER REFERENCES books (id)',
			sqlite: 'book_id INTEGER REFERENCES books (id)',
			mysql: 'book_id INT, FOREIGN KEY (book_id) REFERENCES books (id)'
		},
		note: {
			en: 'PostgreSQL and SQLite enforce a REFERENCES written next to the column. MySQL 8 accepts it but ignores it: write the foreign key as its own line, FOREIGN KEY (column) REFERENCES table (column), which works everywhere.',
			de: 'PostgreSQL und SQLite setzen ein REFERENCES direkt an der Spalte durch. MySQL 8 akzeptiert es, ignoriert es aber: Schreib den Fremdschlüssel als eigene Zeile, FOREIGN KEY (spalte) REFERENCES tabelle (spalte), das funktioniert überall.'
		}
	},
	foreignKeyCheck: {
		title: { en: 'Are foreign keys checked?', de: 'Werden Fremdschlüssel geprüft?' },
		syntax: {
			postgres: 'always',
			sqlite: 'PRAGMA foreign_keys = ON;  (per connection; off by default)',
			mysql: 'always (InnoDB tables)'
		},
		note: {
			en: 'SQLite only checks foreign keys after PRAGMA foreign_keys = ON, for every new connection. This app switches it on.',
			de: 'SQLite prüft Fremdschlüssel nur nach PRAGMA foreign_keys = ON, bei jeder neuen Verbindung. Diese App schaltet es ein.'
		}
	},
	alterColumn: {
		title: { en: 'Change a column’s type', de: 'Den Typ einer Spalte ändern' },
		syntax: {
			postgres: 'ALTER TABLE books ALTER COLUMN stock TYPE BIGINT',
			sqlite: '(not possible: create a new table and copy the rows)',
			mysql: 'ALTER TABLE books MODIFY stock BIGINT NOT NULL'
		},
		note: {
			en: 'SQLite’s ALTER TABLE is limited: it can add, rename and drop columns and add a CHECK, but not change a type or add a UNIQUE, PRIMARY KEY or FOREIGN KEY constraint. It also can’t add a UNIQUE or PRIMARY KEY column, or drop one.',
			de: 'SQLites ALTER TABLE ist eingeschränkt: Es kann Spalten hinzufügen, umbenennen und entfernen und einen CHECK hinzufügen, aber keinen Typ ändern und keinen UNIQUE-, PRIMARY-KEY- oder FOREIGN-KEY-Constraint hinzufügen. Es kann auch keine UNIQUE- oder PRIMARY-KEY-Spalte hinzufügen oder entfernen.'
		}
	},
	explain: {
		title: { en: 'Showing the query plan', de: 'Den Abfrageplan anzeigen' },
		syntax: {
			postgres: 'EXPLAIN SELECT …',
			sqlite: 'EXPLAIN QUERY PLAN SELECT …',
			mysql: 'EXPLAIN SELECT …'
		},
		note: {
			en: 'All three show the plan without running the query, each in its own format: PostgreSQL as a tree of steps with cost estimates, SQLite as short lines (SCAN or SEARCH), MySQL as a table with one row per table (type ALL means a full scan). In SQLite, plain EXPLAIN shows the low-level bytecode instead.',
			de: 'Alle drei zeigen den Plan, ohne die Abfrage auszuführen, jeweils in eigenem Format: PostgreSQL als Baum von Schritten mit geschätzten Kosten, SQLite als kurze Zeilen (SCAN oder SEARCH), MySQL als Tabelle mit einer Zeile pro Tabelle (type ALL bedeutet Full Scan). In SQLite zeigt ein einfaches EXPLAIN stattdessen den Bytecode.'
		}
	},
	smallTablePlan: {
		title: { en: 'An index on a small table', de: 'Ein Index auf einer kleinen Tabelle' },
		syntax: {
			postgres: 'Seq Scan on books  (index ignored: 16 rows are cheaper to read)',
			sqlite: 'SEARCH books USING INDEX books_price_idx (price>?)',
			mysql: 'depends on the estimated rows; often type ALL for tiny tables'
		},
		note: {
			en: 'PostgreSQL estimates what each plan costs and reads a tiny table in full, even when an index exists. SQLite uses a fitting index whenever it can. Neither changes the result, only the way to get it.',
			de: 'PostgreSQL schätzt die Kosten jedes Plans und liest eine winzige Tabelle ganz, auch wenn es einen Index gibt. SQLite nimmt einen passenden Index, wann immer es geht. Das Ergebnis ändert sich dadurch nie, nur der Weg dorthin.'
		}
	},
	listIndexes: {
		title: { en: 'Listing a table’s indexes', de: 'Die Indizes einer Tabelle auflisten' },
		syntax: {
			postgres: "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'customers'",
			sqlite: "SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'customers'",
			mysql: 'SHOW INDEX FROM customers'
		},
		note: {
			en: 'Every database lists its indexes in its own catalog. PostgreSQL and MySQL show an index for the primary key; in SQLite an INTEGER PRIMARY KEY is the row id the table is stored by, so it needs no separate index. Indexes the database made for UNIQUE are called sqlite_autoindex_… in SQLite and have no CREATE statement.',
			de: 'Jede Datenbank listet ihre Indizes in ihrem eigenen Katalog. PostgreSQL und MySQL zeigen einen Index für den Primärschlüssel; in SQLite ist ein INTEGER PRIMARY KEY die Zeilen-ID, nach der die Tabelle gespeichert ist, er braucht also keinen eigenen Index. Indizes, die die Datenbank für UNIQUE angelegt hat, heißen in SQLite sqlite_autoindex_… und haben keine CREATE-Anweisung.'
		}
	},
	foreignKeyIndex: {
		title: { en: 'Indexes on foreign keys', de: 'Indizes auf Fremdschlüsseln' },
		syntax: {
			postgres: 'none: CREATE INDEX orders_customer_idx ON orders (customer_id)',
			sqlite: 'none: CREATE INDEX orders_customer_idx ON orders (customer_id)',
			mysql: 'created automatically with the FOREIGN KEY (InnoDB)'
		},
		note: {
			en: 'A primary key and UNIQUE always get an index. A foreign key does not in PostgreSQL and SQLite: create one yourself if you join or filter on that column. MySQL creates one for every foreign key.',
			de: 'Ein Primärschlüssel und UNIQUE bekommen immer einen Index. Ein Fremdschlüssel in PostgreSQL und SQLite nicht: Leg selbst einen an, wenn du über diese Spalte verknüpfst oder filterst. MySQL legt für jeden Fremdschlüssel einen an.'
		}
	},
	expressionIndex: {
		title: { en: 'An index on an expression', de: 'Ein Index auf einem Ausdruck' },
		syntax: {
			postgres: 'CREATE INDEX customers_email_lower_idx ON customers (LOWER(email))',
			sqlite: 'CREATE INDEX customers_email_lower_idx ON customers (LOWER(email))',
			mysql: 'CREATE INDEX customers_email_lower_idx ON customers ((LOWER(email)))'
		},
		note: {
			en: 'An index stores the values of a column, so WHERE LOWER(email) = … can’t use an index on email. An index on the expression itself can. MySQL (8.0.13 and later) needs an extra pair of parentheses around the expression.',
			de: 'Ein Index speichert die Werte einer Spalte, daher kann WHERE LOWER(email) = … keinen Index auf email nutzen. Ein Index auf dem Ausdruck selbst kann es. MySQL (ab 8.0.13) braucht ein zusätzliches Klammerpaar um den Ausdruck.'
		}
	},
	dropIndex: {
		title: { en: 'Removing an index', de: 'Einen Index entfernen' },
		syntax: {
			postgres: 'DROP INDEX books_price_idx',
			sqlite: 'DROP INDEX books_price_idx',
			mysql: 'DROP INDEX books_price_idx ON books'
		},
		note: {
			en: 'In PostgreSQL and SQLite an index name is unique in the whole schema, so DROP INDEX needs only the name. In MySQL index names belong to a table, so you name the table too.',
			de: 'In PostgreSQL und SQLite ist ein Indexname im ganzen Schema eindeutig, DROP INDEX braucht also nur den Namen. In MySQL gehören Indexnamen zu einer Tabelle, daher nennst du die Tabelle mit.'
		}
	},
	startTransaction: {
		title: { en: 'Starting a transaction', de: 'Eine Transaktion beginnen' },
		syntax: {
			postgres: 'BEGIN; … COMMIT;',
			sqlite: 'BEGIN; … COMMIT;',
			mysql: 'START TRANSACTION; … COMMIT;'
		},
		note: {
			en: 'All three run every statement in its own transaction until you start one (autocommit). PostgreSQL and MySQL accept both BEGIN and START TRANSACTION; SQLite only knows BEGIN. MySQL prefers START TRANSACTION because BEGIN also starts a block in its stored procedures. END works like COMMIT in PostgreSQL and SQLite.',
			de: 'Alle drei führen jede Anweisung in einer eigenen Transaktion aus, bis du eine beginnst (Autocommit). PostgreSQL und MySQL verstehen BEGIN und START TRANSACTION, SQLite nur BEGIN. MySQL bevorzugt START TRANSACTION, weil BEGIN in seinen Stored Procedures auch einen Block einleitet. END wirkt in PostgreSQL und SQLite wie COMMIT.'
		}
	},
	errorInTransaction: {
		title: { en: 'An error inside a transaction', de: 'Ein Fehler in einer Transaktion' },
		syntax: {
			postgres: '-- after an error: only ROLLBACK',
			sqlite: '-- after an error: COMMIT or ROLLBACK',
			mysql: '-- after an error: COMMIT or ROLLBACK'
		},
		note: {
			en: 'When a statement fails inside a transaction, PostgreSQL marks the whole transaction as failed: it refuses every further statement, and COMMIT turns into ROLLBACK. SQLite and MySQL undo only the failed statement and keep the transaction open, so you decide whether to commit the rest.',
			de: 'Schlägt eine Anweisung in einer Transaktion fehl, markiert PostgreSQL die ganze Transaktion als gescheitert: Es lehnt jede weitere Anweisung ab, und COMMIT wird zu ROLLBACK. SQLite und MySQL machen nur die fehlgeschlagene Anweisung rückgängig und lassen die Transaktion offen, du entscheidest also, ob der Rest gespeichert wird.'
		}
	},
	strayCommands: {
		title: {
			en: 'COMMIT without a transaction, BEGIN inside one',
			de: 'COMMIT ohne Transaktion, BEGIN mittendrin'
		},
		syntax: {
			postgres: 'COMMIT;  -- WARNING: there is no transaction in progress',
			sqlite: 'COMMIT;  -- error: no transaction is active',
			mysql: 'COMMIT;  -- nothing happens'
		},
		note: {
			en: 'PostgreSQL only warns about a COMMIT or ROLLBACK without a transaction and about a second BEGIN inside one. SQLite refuses both with an error. MySQL ignores a stray COMMIT, but a second START TRANSACTION first commits the open transaction, silently.',
			de: 'PostgreSQL warnt bei COMMIT oder ROLLBACK ohne Transaktion und bei einem zweiten BEGIN in einer offenen nur. SQLite lehnt beides mit einem Fehler ab. MySQL ignoriert ein überzähliges COMMIT, aber ein zweites START TRANSACTION speichert zuerst die offene Transaktion, ohne Meldung.'
		}
	},
	transactionalDdl: {
		title: { en: 'CREATE TABLE inside a transaction', de: 'CREATE TABLE in einer Transaktion' },
		syntax: {
			postgres: 'BEGIN; CREATE TABLE gifts (…); ROLLBACK;  -- gone',
			sqlite: 'BEGIN; CREATE TABLE gifts (…); ROLLBACK;  -- gone',
			mysql: 'START TRANSACTION; CREATE TABLE gifts (…); ROLLBACK;  -- stays'
		},
		note: {
			en: 'In PostgreSQL and SQLite, CREATE, ALTER and DROP are part of the transaction, and ROLLBACK undoes them. In MySQL each of them commits the open transaction first and can’t be rolled back.',
			de: 'In PostgreSQL und SQLite gehören CREATE, ALTER und DROP zur Transaktion, und ROLLBACK macht sie rückgängig. In MySQL speichert jede dieser Anweisungen zuerst die offene Transaktion und lässt sich nicht zurückrollen.'
		}
	},
	savepoints: {
		title: { en: 'Savepoints', de: 'Sicherungspunkte' },
		syntax: {
			postgres: 'SAVEPOINT s; … ROLLBACK TO SAVEPOINT s;',
			sqlite: 'SAVEPOINT s; … ROLLBACK TO SAVEPOINT s;',
			mysql: 'SAVEPOINT s; … ROLLBACK TO SAVEPOINT s;'
		},
		note: {
			en: 'The same in all three. ROLLBACK TO SAVEPOINT undoes what came after the savepoint and keeps the transaction open; in PostgreSQL it also clears a failed state. In PostgreSQL a savepoint needs a transaction; in SQLite a SAVEPOINT outside one starts a transaction.',
			de: 'In allen dreien gleich. ROLLBACK TO SAVEPOINT macht rückgängig, was nach dem Sicherungspunkt kam, und lässt die Transaktion offen; in PostgreSQL hebt es auch einen gescheiterten Zustand auf. In PostgreSQL braucht ein Sicherungspunkt eine Transaktion; in SQLite beginnt ein SAVEPOINT außerhalb einer Transaktion eine.'
		}
	},
	isolationLevel: {
		title: { en: 'What another session sees', de: 'Was eine andere Sitzung sieht' },
		syntax: {
			postgres: 'BEGIN ISOLATION LEVEL REPEATABLE READ;',
			sqlite: 'BEGIN IMMEDIATE;',
			mysql: 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED; START TRANSACTION;'
		},
		note: {
			en: 'No dialect shows you changes that aren’t committed. PostgreSQL defaults to READ COMMITTED: each statement sees what was committed before it began. MySQL (InnoDB) defaults to REPEATABLE READ: the whole transaction keeps seeing the data as it was at its first read. SQLite lets only one session write at a time and isolates completely (SERIALIZABLE); BEGIN IMMEDIATE takes the write lock right away.',
			de: 'Kein Dialekt zeigt dir Änderungen, die nicht gespeichert sind. PostgreSQL nutzt standardmäßig READ COMMITTED: Jede Anweisung sieht, was gespeichert war, bevor sie begann. MySQL (InnoDB) nutzt REPEATABLE READ: Die ganze Transaktion sieht die Daten weiter so wie beim ersten Lesen. SQLite lässt immer nur eine Sitzung schreiben und isoliert vollständig (SERIALIZABLE); BEGIN IMMEDIATE holt die Schreibsperre sofort.'
		}
	},
	selectForUpdate: {
		title: {
			en: 'Locking rows you are about to change',
			de: 'Zeilen sperren, die du ändern willst'
		},
		syntax: {
			postgres: 'SELECT stock FROM books WHERE id = 7 FOR UPDATE;',
			sqlite: 'BEGIN IMMEDIATE; SELECT stock FROM books WHERE id = 7;',
			mysql: 'SELECT stock FROM books WHERE id = 7 FOR UPDATE;'
		},
		note: {
			en: 'PostgreSQL and MySQL lock single rows: FOR UPDATE makes every other session that wants to change those rows wait until you commit. SQLite has no FOR UPDATE because it locks the whole database for writing; BEGIN IMMEDIATE takes that lock before you read.',
			de: 'PostgreSQL und MySQL sperren einzelne Zeilen: FOR UPDATE lässt jede andere Sitzung, die diese Zeilen ändern will, warten, bis du speicherst. SQLite kennt kein FOR UPDATE, weil es zum Schreiben die ganze Datenbank sperrt; BEGIN IMMEDIATE holt diese Sperre, bevor du liest.'
		}
	}
} satisfies Record<string, DialectFeature>;

export type FeatureId = keyof typeof features;
