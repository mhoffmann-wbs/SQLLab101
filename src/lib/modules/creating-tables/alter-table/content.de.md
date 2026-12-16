<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';

	const add = String.raw`ALTER TABLE books ADD COLUMN pages INTEGER;
UPDATE books SET pages = 320 WHERE id = 1;
SELECT id, title, pages FROM books WHERE id <= 3 ORDER BY id`;
	const notNull = String.raw`ALTER TABLE books ADD COLUMN isbn TEXT NOT NULL`;
	const notNullDefault = String.raw`ALTER TABLE books ADD COLUMN isbn TEXT NOT NULL DEFAULT 'unknown';
SELECT id, title, isbn FROM books WHERE id <= 3 ORDER BY id`;
	const rename = String.raw`ALTER TABLE authors RENAME COLUMN born_year TO birth_year;
SELECT id, name, birth_year FROM authors WHERE id <= 3 ORDER BY id`;
	const oldName = String.raw`ALTER TABLE authors RENAME COLUMN born_year TO birth_year;
SELECT born_year FROM authors`;
	const drop = String.raw`ALTER TABLE employees DROP COLUMN salary;
SELECT * FROM employees WHERE id = 1`;
	const renameTable = String.raw`ALTER TABLE authors RENAME TO writers;
SELECT b.title, w.name
FROM books b JOIN writers w ON w.id = b.author_id
WHERE b.id <= 3
ORDER BY b.id`;
	const changeType = {
		sql: String.raw`ALTER TABLE books ALTER COLUMN stock TYPE BIGINT`,
		mysql: String.raw`ALTER TABLE books MODIFY stock BIGINT NOT NULL`,
		features: ['alterColumn']
	};
	const dropUnique = String.raw`ALTER TABLE customers DROP COLUMN email`;
</script>

Eine Tabelle ist selten fertig. Der Laden will die Seitenzahl speichern, eine Spalte hat einen schlechten Namen, eine alte Spalte wird nicht mehr gebraucht. Du musst die Tabelle nicht löschen und ihre Zeilen verlieren: **ALTER TABLE** ändert sie an Ort und Stelle.

```sql
ALTER TABLE tabelle ADD COLUMN spalte typ
```

Hier fügt der Laden `books` eine Spalte `format` mit dem Standardwert `'paperback'` hinzu:

<StepPlayer sql={examples.format} start="alter" />

Der Schritt **ALTER TABLE** zeigt `books` mit der neuen Spalte ganz rechts, markiert als „gesetzt“. Die Tabelle hat 16 Zeilen, und alle haben den Wert `paperback` bekommen: Eine vorhandene Zeile erhält den **DEFAULT**. Ohne DEFAULT bekäme jede vorhandene Zeile NULL, denn die Datenbank kann keinen Wert erraten.

<TryThis>

- Klick auf **Abfrage ändern** und entferne `DEFAULT 'paperback'`. Wie sieht die neue Spalte jetzt aus?
- Ersetze die Anweisung durch `ALTER TABLE books DROP COLUMN stock`. Was zeigt der Schritt?
- Probier `ALTER TABLE authors RENAME COLUMN born_year TO birth_year`. Was ändert sich in der Tabelle, und was bleibt gleich?

</TryThis>

## Spalte hinzufügen, dann füllen

Eine neue Spalte ohne DEFAULT ist in jeder Zeile NULL. Du füllst sie mit UPDATE, wie im Kapitel über Datenänderungen:

<SqlPanel snippet={add} fresh />

Buch 1 hat jetzt 320 Seiten, die Bücher 2 und 3 sind noch NULL.

Eine neue Spalte kann `NOT NULL` sein, aber es gibt einen Haken. Die vorhandenen Zeilen müssten einen Wert bekommen, und ohne DEFAULT gibt es keinen:

<SqlPanel snippet={notNull} fresh />

Die Anweisung scheitert. PostgreSQL sagt, die Spalte „contains null values“; SQLite weigert sich, eine NOT-NULL-Spalte mit dem Vorgabewert NULL hinzuzufügen. Gib der Spalte einen DEFAULT, dann klappt es, weil die vorhandenen Zeilen diesen Wert bekommen:

<SqlPanel snippet={notNullDefault} fresh />

## Umbenennen und entfernen

`RENAME COLUMN … TO …` ändert nur den Namen. Die Daten bleiben, aber jede Abfrage mit dem alten Namen geht kaputt:

<SqlPanel snippet={rename} fresh />

<SqlPanel snippet={oldName} fresh />

Das zweite Panel scheitert: Der alte Name existiert nicht mehr (PostgreSQL: `column "born_year" does not exist`, SQLite: `no such column: born_year`). Prüf nach einer Umbenennung die Abfragen, die den Namen benutzen.

`DROP COLUMN` entfernt eine Spalte **mit allen ihren Werten**. Es gibt kein Rückgängig:

<SqlPanel snippet={drop} fresh />

Die Spalte `salary` ist weg, fünf Spalten bleiben übrig. Die Schrittansicht zeigt die entfernte Spalte genauso durchgestrichen.

`RENAME TO` gibt der Tabelle einen neuen Namen. Der Fremdschlüssel aus `books` zieht mit der Tabelle zum neuen Namen um, ein Join funktioniert also wie vorher, solange die Abfrage den neuen Namen benutzt:

<SqlPanel snippet={renameTable} fresh />

Der Join über `writers` liefert dieselben Autoren wie vorher.

## Was dein Dialekt nicht ändern kann

PostgreSQL kann den Typ einer Spalte ändern. SQLite kann das nicht: Sein ALTER TABLE kann Spalten nur hinzufügen, umbenennen und entfernen.

<SqlPanel snippet={changeType} fresh />

In PostgreSQL klappt das. In SQLite ist es ein Syntaxfehler. Ähnlich begrenzt ist es, einer vorhandenen Tabelle eine Regel hinzuzufügen: PostgreSQL und MySQL fügen jeden Constraint mit `ALTER TABLE … ADD CONSTRAINT name …` hinzu, SQLite nur einen CHECK, etwa `ALTER TABLE books ADD CHECK (stock >= 0)`. Für alles andere legst du in SQLite eine neue Tabelle mit der gewünschten Struktur an, kopierst die Zeilen mit `INSERT INTO … SELECT` und löschst die alte Tabelle.

SQLite kann auch keine Spalte entfernen, die eine Regel wie UNIQUE oder PRIMARY KEY trägt:

<SqlPanel snippet={dropUnique} fresh />

PostgreSQL entfernt `customers.email` ohne Einwand. SQLite antwortet `cannot drop UNIQUE column: "email"`.

**Dialekt-Hinweis:** Bei ALTER TABLE unterscheiden sich die Dialekte am stärksten.

- **Typ ändern:** PostgreSQL `ALTER COLUMN … TYPE`, MySQL `MODIFY spalte typ` (du wiederholst die ganze Spaltendefinition), SQLite: nicht möglich.
- **Grenzen von SQLite:** Es kann keine UNIQUE- oder PRIMARY-KEY-Spalte hinzufügen und keine Spalte mit einer solchen Regel entfernen.
- **NOT NULL hinzufügen:** Eine NOT-NULL-Spalte braucht in einer Tabelle mit Zeilen einen DEFAULT. Die Fehlermeldung unterscheidet sich zwischen PostgreSQL und SQLite.

**Fazit:** ALTER TABLE ändert eine Tabelle, ohne ihre Zeilen zu verlieren. ADD COLUMN füllt vorhandene Zeilen mit NULL oder dem DEFAULT, eine NOT-NULL-Spalte braucht also einen DEFAULT. RENAME COLUMN und RENAME TO ändern nur Namen, aber Abfragen mit dem alten Namen gehen kaputt. DROP COLUMN löscht die Daten endgültig. SQLite kann den Typ einer Spalte nicht ändern und als Constraint nur einen CHECK hinzufügen.
