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
	'dialect.label': 'SQL-Dialekt',
	'sql.editorLabel': 'SQL-Editor',
	'sql.run': 'Ausführen',
	'sql.shortcut': 'Strg + Enter',
	'sql.running': 'Wird ausgeführt …',
	'sql.starting':
		'{engine} startet in deinem Browser. Beim ersten Mal dauert das ein paar Sekunden …',
	'sql.resetQuery': 'Abfrage zurücksetzen',
	'sql.resetDb': 'Datenbank zurücksetzen',
	'sql.fresh': 'Jeder Lauf beginnt mit den ursprünglichen Daten.',
	'sql.dbReset': 'Die Datenbank ist wieder im Ausgangszustand.',
	'sql.rows': '{n} Zeilen',
	'sql.rowsOne': '1 Zeile',
	'sql.affected': '{command}: {n} Zeilen geändert',
	'sql.affectedOne': '{command}: 1 Zeile geändert',
	'sql.done': '{command}: erledigt',
	'sql.noRows': 'Die Abfrage hat keine Zeilen geliefert.',
	'sql.error': '{engine} hat einen Fehler gemeldet',
	'sql.errorOf': '{engine} hat in Anweisung {n} einen Fehler gemeldet',
	'sql.txOpen':
		'Eine Transaktion ist noch offen. Ihre Änderungen sieht bis zum COMMIT nur diese Sitzung; ROLLBACK macht sie rückgängig.',
	'sql.txFailed':
		'Die Transaktion ist gescheitert. {engine} lehnt jede Anweisung ab, bis sie endet: mit ROLLBACK (auch ein COMMIT rollt zurück).',
	'sql.txFresh': ' Der nächste Lauf beginnt ohnehin wieder mit den ursprünglichen Daten.',
	'sql.truncated': 'Die ersten {shown} von {n} Zeilen werden angezeigt.',
	'sql.ranOn': 'Lief auf {engine} in {ms} ms',
	'sql.result': 'Ergebnis',
	'sql.resultOf': 'Ergebnis von Anweisung {n}',
	'sql.differs': 'Unterscheidet sich zwischen Dialekten',
	'sql.compare': 'Dialekte vergleichen',
	'sql.mysqlEquivalent':
		'MySQL läuft nicht im Browser. Du siehst die MySQL-Version; ausgeführt wurde das PostgreSQL-Gegenstück.',
	'sql.mysqlSame':
		'MySQL läuft nicht im Browser, deshalb lief das auf PostgreSQL. In MySQL lautet die Abfrage genauso.',
	'sql.mysqlEdited': 'MySQL läuft nicht im Browser, deshalb lief deine Abfrage auf PostgreSQL.',
	'step.from': 'FROM',
	'step.where': 'WHERE',
	'step.select': 'SELECT',
	'step.distinct': 'DISTINCT',
	'step.orderBy': 'ORDER BY',
	'step.limit': 'LIMIT',
	'step.result': 'Ergebnis',
	'step.steps': 'Schritte der Abfrage',
	'step.prev': 'Vorheriger Schritt',
	'step.next': 'Nächster Schritt',
	'step.play': 'Alle Schritte abspielen',
	'step.pause': 'Pause',
	'step.edit': 'Abfrage ändern',
	'step.done': 'Fertig',
	'step.reset': 'Ursprüngliche Abfrage',
	'step.explainFrom': 'Die Abfrage beginnt mit allen {n} Zeilen der Tabelle {table}.',
	'step.explainWhere':
		'Die Bedingung wird für jede Zeile geprüft. {t} Zeilen ergeben TRUE und bleiben; {f} ergeben FALSE und fliegen raus.',
	'step.explainWhereNull':
		'{u} Zeilen ergeben NULL (unbekannt). Auch sie fliegen raus: WHERE behält nur TRUE.',
	'step.explainWhereNullOne':
		'1 Zeile ergibt NULL (unbekannt). Auch sie fliegt raus: WHERE behält nur TRUE.',
	'step.explainWhereOne':
		'Die Bedingung wird für jede Zeile geprüft. TRUE bleibt, FALSE fliegt raus: {t}-mal TRUE, {f}-mal FALSE.',
	'step.explainSelect': 'SELECT liest die markierten Spalten und baut daraus die Ergebnisspalten.',
	'step.explainSelectStar': '* bedeutet: alle Spalten, in der Reihenfolge der Tabelle.',
	'step.explainDistinct':
		'DISTINCT entfernt Zeilen, die eine frühere Zeile genau wiederholen: {d} Duplikate fallen weg.',
	'step.explainDistinctOne':
		'DISTINCT entfernt Zeilen, die eine frühere Zeile genau wiederholen: 1 Duplikat fällt weg.',
	'step.explainDistinctNone': 'DISTINCT findet hier keine Duplikate; alle Zeilen bleiben.',
	'step.explainOrder': 'ORDER BY sortiert die Zeilen.',
	'step.explainOrderExtra':
		'Spalten mit der Markierung „Sortierschlüssel“ dienen nur zum Sortieren und gehören nicht zum Ergebnis.',
	'step.explainOrderNulls':
		'NULL zählt in PostgreSQL als größer als jeder Wert, in SQLite und MySQL als kleiner.',
	'step.explainLimit': 'LIMIT behält {k} der {n} Zeilen.',
	'step.explainOffset': 'OFFSET überspringt zuerst {o} Zeilen.',
	'step.values': 'VALUES',
	'step.insert': 'INSERT INTO',
	'step.set': 'SET',
	'step.delete': 'DELETE',
	'step.conflict': 'ON CONFLICT',
	'step.returning': 'RETURNING',
	'step.explainConflictTarget':
		'ON CONFLICT ({key}) prüft jede neue Zeile: Ist ihr Wert in {key} in {table} schon vergeben?',
	'step.explainConflictAny':
		'Ohne Spaltenliste prüft ON CONFLICT jede neue Zeile gegen jeden Schlüssel von {table}: den Primärschlüssel und jede UNIQUE-Spalte.',
	'step.explainIgnore':
		'INSERT IGNORE prüft jede neue Zeile gegen jeden Schlüssel von {table} und überspringt eine Zeile, deren Schlüssel vergeben ist. Andere Fehler (NULL in einer NOT-NULL-Spalte, ein zu langer Text) macht es ebenfalls zu Warnungen, es kann also Fehler verstecken.',
	'step.explainDuplicateKey':
		'ON DUPLICATE KEY prüft jede neue Zeile gegen jeden Schlüssel von {table}: den Primärschlüssel und jede UNIQUE-Spalte.',
	'step.explainConflictCounts':
		'Schlüssel frei, die Zeile wird eingefügt: {i}. Schlüssel vergeben, die vorhandene Zeile wird aktualisiert: {u}. Übersprungen: {s}.',
	'step.explainConflictNothing':
		'DO NOTHING lässt die vorhandene Zeile in Ruhe und verwirft die neue.',
	'step.explainConflictSkipCounts':
		'Schlüssel frei, die Zeile wird eingefügt: {i}. Schlüssel vergeben, die Zeile wird übersprungen: {s}.',
	'step.explainConflictUpdate':
		'DO UPDATE SET ändert stattdessen die vorhandene Zeile. Darin ist excluded die neue Zeile, die du einfügen wolltest.',
	'step.explainDuplicateUpdate':
		'UPDATE ändert stattdessen die vorhandene Zeile. Darin ist {alias} die neue Zeile, die du einfügen wolltest.',
	'step.explainUpsert':
		'INSERT fügt die neuen Zeilen ein ({i}) und aktualisiert die vorhandenen ({u}): {k} Zeilen geändert. {table} hat jetzt {n} Zeilen.',
	'step.explainUpsertMysql':
		'MySQL meldet hier {m} betroffene Zeilen: 1 pro eingefügte Zeile und 2 pro aktualisierte (0, wenn sich nichts ändert).',
	'step.explainReturning.insert':
		'RETURNING gibt dir die Zeilen zurück, die INSERT eingefügt oder aktualisiert hat ({k}), mit ihren Werten jetzt. Praktisch für ids, die die Datenbank vergeben hat.',
	'step.explainReturning.update':
		'RETURNING gibt dir die Zeilen zurück, die UPDATE geändert hat ({k}), mit ihren neuen Werten.',
	'step.explainReturning.delete':
		'RETURNING gibt dir die Zeilen zurück, die DELETE entfernt hat ({k}), mit den Werten, die sie hatten.',
	'step.tableAfter': 'Tabelle danach',
	'step.explainFromUpdate':
		'UPDATE arbeitet auf der Tabelle {table}. Es beginnt mit allen {n} Zeilen; WHERE wählt dann die aus, die geändert werden.',
	'step.explainFromDelete':
		'DELETE arbeitet auf der Tabelle {table}. Es beginnt mit allen {n} Zeilen; WHERE wählt dann die aus, die gelöscht werden.',
	'step.explainNoWhere.update': 'Es gibt kein WHERE: Jede Zeile wird geändert.',
	'step.explainNoWhere.delete': 'Es gibt kein WHERE: Jede Zeile wird gelöscht.',
	'step.explainWhereDml.update':
		'Die Bedingung wird für jede Zeile geprüft. Die {t} Zeilen mit TRUE werden geändert; die anderen {f} bleiben, wie sie sind.',
	'step.explainWhereDml.delete':
		'Die Bedingung wird für jede Zeile geprüft. Die {t} Zeilen mit TRUE werden gelöscht; die anderen {f} bleiben.',
	'step.explainWhereDmlNull.update':
		'{u} davon ergeben NULL (unbekannt). Wie FALSE lässt NULL eine Zeile unverändert: Nur TRUE zählt.',
	'step.explainWhereDmlNull.delete':
		'{u} davon ergeben NULL (unbekannt). Wie FALSE behält NULL eine Zeile: Nur TRUE zählt.',
	'step.explainSet':
		'SET schreibt die neuen Werte in die {k} Zeilen, die WHERE ausgewählt hat. Jeder neue Wert wird aus den alten Werten der Zeile berechnet; der alte Wert steht durchgestrichen davor.',
	'step.explainSetOne':
		'SET schreibt die neuen Werte in die 1 Zeile, die WHERE ausgewählt hat. Der neue Wert wird aus den alten Werten der Zeile berechnet; der alte Wert steht durchgestrichen davor.',
	'step.explainFromUpdateJoin':
		'UPDATE arbeitet auf der Tabelle {table}. Es beginnt mit allen {n} Zeilen; dann wird die andere Tabelle dazu verbunden, damit jede Zeile Werte aus einer passenden Zeile dort lesen kann.',
	'step.explainWhereUpdateJoin':
		'Die Bedingung wird für jede verbundene Zeile geprüft. Die {t} Zeilen mit TRUE bestimmen, welche Zeilen von {table} sich ändern und welche Werte sie lesen; die anderen {f} fallen weg.',
	'step.explainSetJoin':
		'SET schreibt die neuen Werte in die {k} Zeilen von {table}, die eine passende Zeile gefunden haben. Die neuen Werte können Spalten beider Tabellen nutzen; der alte Wert steht durchgestrichen daneben.',
	'step.explainSetJoinOne':
		'SET schreibt die neuen Werte in die 1 Zeile von {table}, die eine passende Zeile gefunden hat. Die neuen Werte können Spalten beider Tabellen nutzen; der alte Wert steht durchgestrichen daneben.',
	'step.explainSetAmbiguous':
		'Vorsicht: {a} Zeilen von {table} passten zu mehreren Zeilen. Jede wird nur einmal geändert, mit einem ihrer Treffer, und welchem, legen die Datenbanken nicht fest. Sorge dafür, dass der Join höchstens eine Zeile findet.',
	'step.explainSetAmbiguousOne':
		'Vorsicht: 1 Zeile von {table} passte zu mehreren Zeilen. Sie wird nur einmal geändert, mit einem ihrer Treffer, und welchem, legen die Datenbanken nicht fest. Sorge dafür, dass der Join höchstens eine Zeile findet.',
	'step.explainSetUnchanged':
		'{u} dieser Zeilen bekommen den Wert, den sie schon hatten. PostgreSQL und SQLite zählen sie trotzdem als geändert; MySQL meldet nur Zeilen, deren Werte sich wirklich ändern.',
	'step.explainSetAll':
		'Es gibt kein WHERE, also schreibt SET die neuen Werte in alle {k} Zeilen. Der alte Wert steht durchgestrichen davor.',
	'step.explainSetUnchangedOne':
		'1 dieser Zeilen bekommt den Wert, den sie schon hatte. PostgreSQL und SQLite zählen sie trotzdem als geändert; MySQL meldet nur Zeilen, deren Werte sich wirklich ändern.',
	'step.explainDeleteAllRows': 'Es gibt kein WHERE, also entfernt DELETE alle {k} Zeilen.',
	'step.explainDelete':
		'DELETE entfernt die {k} Zeilen, die WHERE ausgewählt hat. {n} Zeilen bleiben.',
	'step.explainDeleteOne':
		'DELETE entfernt die 1 Zeile, die WHERE ausgewählt hat. {n} Zeilen bleiben.',
	'step.explainDeleteAll': 'Die Tabelle selbst bleibt: Sie ist jetzt leer, mit all ihren Spalten.',
	'step.explainValues': 'VALUES baut {k} neue Zeilen, eine pro Klammerpaar.',
	'step.explainValuesOne': 'VALUES baut 1 neue Zeile aus den Werten in der Klammer.',
	'step.explainValuesNull': 'Spalten, die nicht in der Spaltenliste stehen, bekommen NULL.',
	'step.explainInsert':
		'INSERT INTO hängt die {k} neuen Zeilen an {table} an. Die Tabelle hat jetzt {n} Zeilen.',
	'step.explainInsertOne':
		'INSERT INTO hängt die neue Zeile an {table} an. Die Tabelle hat jetzt {n} Zeilen.',
	'step.explainAfter':
		'So sieht die Tabelle {table} nach der Änderung aus: {n} Zeilen. Die Anweisung selbst gibt keine Zeilen zurück, nur wie viele sie geändert hat.',
	'step.explainAfterOne':
		'So sieht die Tabelle {table} nach der Änderung aus: 1 Zeile. Die Anweisung selbst gibt keine Zeilen zurück, nur wie viele sie geändert hat.',
	'step.explainAfterReturning':
		'So sieht die Tabelle {table} nach der Änderung aus: {n} Zeilen. Zurück gibt die Anweisung die Zeilen aus dem Schritt RETURNING.',
	'step.explainAfterReturningOne':
		'So sieht die Tabelle {table} nach der Änderung aus: 1 Zeile. Zurück gibt die Anweisung die Zeilen aus dem Schritt RETURNING.',
	'step.cascade': 'ON DELETE',
	'step.create': 'CREATE TABLE',
	'step.alter': 'ALTER TABLE',
	'step.drop': 'DROP TABLE',
	'step.explainCascade':
		'ON DELETE CASCADE: {k} Zeilen von {table} haben auf die gelöschten Zeilen gezeigt, also löscht die Datenbank sie mit.',
	'step.explainSetNull':
		'ON DELETE SET NULL: {k} Zeilen von {table} haben auf die gelöschten Zeilen gezeigt. Sie bleiben, aber ihr Verweis ist jetzt NULL.',
	'step.explainCreate':
		'CREATE TABLE legt die neue Tabelle {table} mit {c} Spalten an. Sie hat noch keine Zeilen.',
	'step.explainCreateAs':
		'CREATE TABLE … AS speichert das Ergebnis der Abfrage als neue Tabelle {table}: {n} Zeilen, {c} Spalten. Jede Spalte übernimmt Namen und Typ aus der Abfrage; Regeln wie PRIMARY KEY oder NOT NULL werden nicht übernommen.',
	'step.explainAddConstraint':
		'ADD gibt der Tabelle {table} eine neue Regel: {rule}. Die Datenbank prüft zuerst jede Zeile, die schon in der Tabelle steht; verletzt eine einzige Zeile die Regel, schlägt die ganze Anweisung fehl. Ab jetzt wird auch jedes INSERT und UPDATE geprüft.',
	'step.explainAlterType':
		'Die Spalte {column} bekommt den Typ {type}. Jeder Wert, der schon darin steht, wird in den neuen Typ umgewandelt.',
	'step.explainModify':
		'MODIFY ersetzt die ganze Definition von {column}: Typ {type}. Ein NOT NULL oder DEFAULT, das du nicht noch einmal schreibst, ist weg. Jeder Wert, der schon in der Spalte steht, wird umgewandelt.',
	'step.explainAlterTypeChanged':
		'{k} Werte sehen nach der Umwandlung anders aus; der alte Wert steht durchgestrichen daneben.',
	'step.explainAlterTypeChangedOne':
		'1 Wert sieht nach der Umwandlung anders aus; der alte Wert steht durchgestrichen daneben.',
	'step.explainCreateBadges':
		'Unter jedem Spaltennamen siehst du den Typ und die Regeln (Constraints). Die Datenbank prüft diese Regeln für jede Zeile, die du später einfügst oder änderst.',
	'step.explainCreateExists':
		'Eine Tabelle {table} gibt es schon. IF NOT EXISTS lässt sie, wie sie ist, ohne Fehler: Die Spalten, die du geschrieben hast, werden nicht verwendet.',
	'step.explainDrop':
		'DROP TABLE entfernt die Tabelle {table}: alle {n} Zeilen, ihre Spalten und ihre Regeln.',
	'step.explainDropMissing':
		'Es gibt keine Tabelle {table}. IF EXISTS macht aus dem Fehler nichts.',
	'step.explainDropped':
		'Die Tabelle {table} ist weg. Eine Abfrage darauf gibt jetzt einen Fehler.',
	'step.explainAddColumn': 'ADD COLUMN hängt die Spalte {column} an {table} an.',
	'step.explainAddColumnNull': 'Die Zeilen, die schon da sind, bekommen darin NULL.',
	'step.explainAddColumnValue':
		'Die Zeilen, die schon da sind, bekommen darin den Standardwert {v}.',
	'step.explainDropColumn':
		'DROP COLUMN entfernt die Spalte {column} aus {table}, zusammen mit ihrem Wert in jeder Zeile.',
	'step.explainRenameColumn':
		'RENAME COLUMN gibt der Spalte {from} den neuen Namen {to}. Die Werte bleiben.',
	'step.explainRenameTable':
		'RENAME TO benennt die Tabelle {from} in {to} um. Fremdschlüssel, die auf sie zeigen, folgen dem neuen Namen.',
	'step.explainResult': 'Das Ergebnis hat {n} Zeilen und {c} Spalten.',
	'step.explainResultOne': 'Das Ergebnis hat 1 Zeile und {c} Spalten.',
	'step.order':
		'Geschriebene Reihenfolge ≠ Ausführungsreihenfolge: Die Datenbank führt FROM zuerst und SELECT spät aus.',
	'step.syntaxError': 'Das ist noch kein gültiges SQL',
	'step.unsupported':
		'Diese Abfrage kann die Visualisierung noch nicht zeigen. In einem SQL-Panel kannst du sie trotzdem ausführen.',
	'step.runtimeError': '{engine} würde einen Fehler melden',
	'step.mysqlRules': 'Mit den Regeln von MySQL (simuliert)',
	'step.join': 'JOIN',
	'step.groupBy': 'GROUP BY',
	'step.having': 'HAVING',
	'step.explainJoin':
		'JOIN stellt jede Zeile neben jede Zeile von {table}, für die die ON-Bedingung TRUE ist: {k} Zeilen.',
	'step.explainCross':
		'CROSS JOIN kombiniert jede Zeile mit jeder Zeile von {table}: {n} × {m} = {k} Zeilen.',
	'step.explainJoinDropped':
		'Zeilen ohne Partner: {d}. Dieser Join verwirft sie (durchgestrichen).',
	'step.explainJoinPadded':
		'Zeilen ohne Partner: {p}. Dieser Outer Join behält sie und füllt die fehlende Seite mit NULL.',
	'step.explainGroup':
		'GROUP BY steckt Zeilen mit gleichen Werten in eine Gruppe: {g} Gruppen. Die Spalte Gruppe zeigt, wohin jede Zeile gehört.',
	'step.explainGroupOne':
		'GROUP BY steckt Zeilen mit gleichen Werten in eine Gruppe. Hier landen alle Zeilen in 1 Gruppe.',
	'step.explainHaving':
		'HAVING prüft seine Bedingung einmal pro Gruppe, mit den Aggregatwerten dieser Gruppe. {t} von {n} Gruppen bleiben.',
	'step.explainSelectGroups':
		'SELECT baut jetzt eine Zeile pro Gruppe: Eine gruppierte Spalte hat in der ganzen Gruppe denselben Wert, und ein Aggregat wie COUNT(*) fasst ihre Zeilen zusammen.',
	'step.explainSelectAll':
		'Ohne GROUP BY fassen die Aggregate alle Zeilen zu einer einzigen Ergebniszeile zusammen.',
	'step.subResult': 'Ergebnis',
	'step.scopeSubquery': 'Unterabfrage',
	'step.scopeDerived': 'Unterabfrage {name}',
	'step.scopeBranch': 'Abfrage {n}',
	'step.theSubquery': 'der Unterabfrage',
	'step.enterCte': 'Zuerst wird die CTE {name} berechnet, wie eine eigene Abfrage.',
	'step.enterSubquery': 'Die Unterabfrage läuft zuerst, wie eine eigene Abfrage.',
	'step.enterBranch': 'Jede Abfrage läuft zuerst für sich. Das ist Abfrage {n}.',
	'step.explainSubCte':
		'Die CTE {name} ist fertig: {n} Zeilen. Ab jetzt kann die Abfrage {name} wie eine Tabelle lesen.',
	'step.explainSubTable':
		'Die Unterabfrage liefert {n} Zeilen. Die äußere Abfrage liest sie wie eine Tabelle namens {name}.',
	'step.explainSubTableNoName':
		'Die Unterabfrage liefert {n} Zeilen. Die äußere Abfrage liest sie wie eine Tabelle.',
	'step.explainSubScalar':
		'Die Unterabfrage liefert einen Wert: {v}. Die äußere Abfrage setzt ihn an die Stelle der Unterabfrage.',
	'step.explainSubScalarNone': 'Die Unterabfrage liefert keine Zeile, ihr Wert ist also NULL.',
	'step.explainSubScalarMany':
		'Sie liefert {n} Zeilen. SQLite nimmt stillschweigend die erste; PostgreSQL und MySQL melden einen Fehler.',
	'step.explainSubList':
		'Die Unterabfrage liefert eine Liste mit {n} Werten. IN prüft jede Zeile gegen diese Liste.',
	'step.explainSubExistsTrue': 'Die Unterabfrage findet {n} Zeilen, EXISTS ist also TRUE.',
	'step.explainSubExistsFalse': 'Die Unterabfrage findet keine Zeilen, EXISTS ist also FALSE.',
	'step.explainCorrelated':
		'Die Unterabfrage liest eine Spalte der äußeren Zeile, deshalb läuft sie für jede Zeile neu (eine korrelierte Unterabfrage). Die Spalte Unterabfrage zeigt, was sie für jede Zeile geliefert hat.',
	'step.explainCorrelatedSelect':
		'Die Unterabfrage liest eine Spalte der äußeren Zeile, deshalb läuft sie für jede Zeile neu (eine korrelierte Unterabfrage).',
	'step.explainUnion':
		'UNION stapelt die Zeilen beider Abfragen ({a} + {b}) und entfernt Duplikate: {k} Zeilen bleiben.',
	'step.explainUnionAll':
		'UNION ALL stapelt die Zeilen beider Abfragen: {a} + {b} = {k} Zeilen. Duplikate bleiben.',
	'step.explainIntersect':
		'INTERSECT behält die Zeilen der linken Abfrage, die auch in der rechten vorkommen: {k} Zeilen. Mit den Zeilen der rechten Abfrage wird nur verglichen.',
	'step.explainExcept':
		'EXCEPT behält die Zeilen der linken Abfrage, die in der rechten nicht vorkommen: {k} Zeilen. Mit den Zeilen der rechten Abfrage wird nur verglichen.',
	'step.explainSetopAll':
		'Mit ALL zählen Duplikate: Jede Zeile der rechten Abfrage passt nur zu einer Zeile der linken.',
	'step.explainSetopNames': 'Die Spaltennamen kommen aus der ersten Abfrage.',
	'table.source': 'Abfrage',
	'table.subquery': 'Unterabfrage',
	'table.lookup': 'nur verglichen',
	'step.window': 'OVER',
	'step.explainWindow':
		'Jetzt laufen die Fensterfunktionen: nach WHERE, GROUP BY und HAVING, vor SELECT. Anders als bei GROUP BY bleibt jede Zeile erhalten; die neue Spalte enthält den Wert für jede Zeile.',
	'step.explainWindowPartitions':
		'PARTITION BY teilt die Zeilen in {p} Partitionen (Spalte Partition). Die Funktion beginnt in jeder von vorn.',
	'step.explainWindowOrder':
		'ORDER BY in OVER sortiert die Zeilen innerhalb jeder Partition, und die Tabelle zeigt sie in dieser Reihenfolge. Die Reihenfolge des Endergebnisses bestimmt trotzdem das ORDER BY der Abfrage selbst.',
	'step.explainWindowRunning':
		'Mit ORDER BY und ohne Rahmen umfasst ein Aggregat die Zeilen vom Anfang der Partition bis zur aktuellen Zeile, dazu die Zeilen mit gleichem Wert: eine laufende Summe.',
	'step.explainWindowFrame':
		'Der Rahmen (ROWS BETWEEN …) legt fest, welche Zeilen rund um die aktuelle die Funktion sieht.',
	'table.partition': 'Partition',
	'table.group': 'Gruppe',
	'table.padded': 'mit NULL aufgefüllt',
	'table.from': 'aus {table}',
	'table.verdict': 'Bedingung',
	'table.sortKey': 'Sortierschlüssel',
	'table.new': 'neu',
	'table.read': 'gelesen',
	'table.duplicateOf': 'wie Zeile {n}',
	'table.dropped': 'entfernt',
	'table.target': 'gesetzt',
	'table.was': 'vorher',
	'table.added': 'neue Zeile',
	'table.changed': 'geändert',
	'table.cascaded': 'durch ON DELETE CASCADE gelöscht',
	'table.upsertInsert': 'Schlüssel frei → einfügen',
	'table.upsertUpdate': '{key} vergeben → aktualisieren',
	'table.upsertSkip': '{key} vergeben → überspringen',
	'table.upsertKeep': '{key} vergeben, WHERE nicht TRUE → überspringen',
	'table.empty': 'Keine Zeilen.',
	'table.rowNumber': 'Zeile',
	'controls.play': 'Abspielen',
	'controls.pause': 'Pause',
	'controls.step': 'Schritt',
	'controls.reset': 'Zurücksetzen',
	'controls.newSeed': 'Neuer Zufallslauf',
	'home.missions':
		'{n} kleine Aufträge im Buchladen. Deine Abfragen werden mit den Zielen abgeglichen.',
	'home.sandbox': 'Die ganze Datenbank, um alles auszuprobieren, mit Verlauf und Zurücksetzen.',
	'nav.practice': 'Üben',
	'nav.missions': 'Missionen',
	'nav.sandbox': 'Sandbox',
	'missions.title': 'Missionen',
	'missions.intro':
		'Kleine Aufträge im Buchladen. Jede Mission erzählt dir, was jemand braucht; die Abfragen schreibst du. Die Mission prüft deine Ergebnisse, also zählt jede Abfrage, die die richtigen Zeilen liefert.',
	'missions.chapterLink': 'Zuerst lernen: Kapitel {n}, {chapter}',
	'missions.goalCount': '{n} Ziele',
	'missions.progress': '{done} von {n} Zielen erreicht',
	'missions.complete': 'Geschafft',
	'missions.forChapter': 'Missionen zu diesem Kapitel',
	'missions.goals': 'Ziele',
	'missions.goalDone': 'erreicht',
	'missions.goalOpen': 'offen',
	'missions.reached': 'Ziel erreicht: {goal}',
	'missions.reachedMany': '{n} Ziele erreicht',
	'missions.success': 'Mission geschafft!',
	'missions.next': 'Nächste Mission: {title}',
	'missions.allDone': 'Zurück zu allen Missionen',
	'missions.hints': 'Tipps',
	'missions.hint': 'Tipp zeigen ({shown}/{n})',
	'missions.anotherHint': 'Noch ein Tipp ({shown}/{n})',
	'missions.solution': 'Lösung zeigen',
	'missions.hideSolution': 'Lösung verbergen',
	'missions.useQuery': 'In den Editor',
	'missions.restart': 'Mission neu starten',
	'missions.restartDone': 'Die Mission beginnt von vorn: Ziele gelöscht, Datenbank zurückgesetzt.',
	'missions.changed':
		'Du hast die Daten verändert, die Ziele beziehen sich aber auf die ursprünglichen Daten. „Mission neu starten“ stellt sie wieder her.',
	'missions.feedbackNoResult':
		'Diese Abfrage hat keine Tabelle geliefert und kann daher kein Ziel erreichen. Ziele brauchen ein SELECT.',
	'missions.feedbackColumns':
		'Nächstes Ziel: „{goal}“. Es braucht {expected} Spalten; dein Ergebnis hat {actual}.',
	'missions.feedbackNames': 'Nächstes Ziel: „{goal}“. Es braucht die Spalten {names}.',
	'missions.feedbackRowCount':
		'Nächstes Ziel: „{goal}“. Es braucht {expected} Zeilen; dein Ergebnis hat {actual}.',
	'missions.feedbackOrder':
		'Nächstes Ziel: „{goal}“. Die Zeilen stimmen, aber nicht in der Reihenfolge, die das Ziel verlangt.',
	'missions.feedbackRows':
		'Nächstes Ziel: „{goal}“. Die Form passt, aber einige Werte sind anders. Prüf deine Bedingungen.',
	'missions.feedbackState':
		'Deine Änderung ergibt noch nicht die Daten, die „{goal}“ verlangt. Wenn ein Schritt schiefging, starte die Mission neu und versuch es noch einmal.',
	'missions.feedbackStateOpen':
		'Offenes Ziel: „{goal}“. Dafür musst du die Daten ändern, eine Abfrage allein reicht nicht.',
	'missions.uncommitted':
		'Deine Transaktion ist noch offen, deine Änderungen sind also noch nicht gespeichert. Ziele, die Daten ändern, zählen erst nach dem COMMIT.',
	'missions.feedbackNone': 'Dieses Ergebnis passt zu keinem offenen Ziel.',
	'sandbox.title': 'Sandbox',
	'sandbox.intro':
		'Die ganze Datenbank des Buchladens, nur für dich. Probier alles aus, auch Daten ändern oder löschen: „Datenbank zurücksetzen“ stellt alles wieder her. Deine Abfragen bleiben unten im Verlauf.',
	'sandbox.schema': 'Tabellen',
	'sandbox.schemaHint':
		'Wähle eine Tabelle, um ihre Spalten zu sehen, oder schreib eine Abfrage dafür in den Editor.',
	'sandbox.diagram': 'Diagramm der Tabellen im Buchladen',
	'sandbox.query': 'Diese Tabelle abfragen',
	'sandbox.rows': '{n} Zeilen',
	'sandbox.history': 'Verlauf',
	'sandbox.historyEmpty': 'Abfragen, die du ausführst, erscheinen hier.',
	'sandbox.clearHistory': 'Verlauf löschen',
	'sandbox.failed': 'Fehler',
	'notFound.title': 'Seite nicht gefunden',
	'notFound.back': 'Zurück zur Startseite'
} satisfies Record<keyof typeof en, string>;
