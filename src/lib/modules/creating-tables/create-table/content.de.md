<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';

	const fill = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER,
  rating INTEGER,
  body VARCHAR(200),
  posted_on DATE
);
INSERT INTO reviews (id, book_id, rating, body, posted_on)
VALUES (1, 1, 5, 'Loved it', '2025-03-01');
INSERT INTO reviews (id, book_id) VALUES (2, 2);
SELECT * FROM reviews`;
	const exists = 'CREATE TABLE books (id INTEGER PRIMARY KEY)';
	const ifNot = String.raw`CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY);
SELECT COUNT(*) AS books FROM books`;
	const types = String.raw`CREATE TABLE offers (
  id INTEGER PRIMARY KEY,
  label TEXT,
  price NUMERIC(6, 2),
  active BOOLEAN
);
INSERT INTO offers (id, label, price, active) VALUES (1, 'Sale', 12.345, TRUE);
SELECT * FROM offers`;
	const noKey = String.raw`CREATE TABLE notes (id INTEGER, label TEXT);
INSERT INTO notes (id, label) VALUES (1, 'a');
INSERT INTO notes (id, label) VALUES (1, 'b');
SELECT * FROM notes`;
	const drop = String.raw`CREATE TABLE scratch (id INTEGER PRIMARY KEY);
DROP TABLE scratch;
SELECT * FROM scratch`;
	const dropIf = String.raw`DROP TABLE IF EXISTS scratch;
SELECT 'no error' AS result`;
	const widget = {
		sql: 'CREATE TABLE gadgets (id INTEGER PRIMARY KEY, kind WIDGET)',
		features: ['typeNames']
	};
	const tooLong = {
		sql: String.raw`CREATE TABLE tags (id INTEGER PRIMARY KEY, label VARCHAR(3));
INSERT INTO tags (id, label) VALUES (1, 'abcd');
SELECT * FROM tags`,
		features: ['varcharLength']
	};
</script>

Bisher hast du mit Tabellen gearbeitet, die schon da waren. **CREATE TABLE** legt eine neue an. Du gibst ihr einen
Namen und für jede Spalte einen Namen und einen **Typ**: welche Art von Wert die Spalte aufnimmt. Der Buchladen
will Rezensionen sammeln, also bauen wir eine Tabelle `reviews`.

<StepPlayer sql={examples.reviews} start="create" />

Der Schritt **CREATE TABLE** zeigt die neue Tabelle: fünf Spalten und keine Zeilen. Unter jedem Spaltennamen steht
der Typ genau so, wie du ihn geschrieben hast, und bei `id` das Kennzeichen `PRIMARY KEY`. Der letzte Schritt,
**Tabelle danach**, zeigt dieselbe leere Tabelle als Teil der Datenbank. Beim Anlegen entstehen keine Zeilen; du
legst nur die Form fest, die jede Zeile haben wird.

Die Spaltenliste steht in Klammern, eine Spalte pro Komma: `Name Typ [Regeln]`. Die Typen, die du am häufigsten brauchst:

- **INTEGER**: ganze Zahlen (Ids, Anzahlen, eine Bewertung von 1 bis 5).
- **TEXT**: Text beliebiger Länge. **VARCHAR(200)**: Text mit höchstens 200 Zeichen.
- **NUMERIC(6, 2)**: exakte Dezimalzahlen mit höchstens 6 Stellen insgesamt, davon 2 nach dem Komma. Nimm sie für Geldbeträge.
- **DATE**: ein Kalendertag wie `'2025-03-01'`.
- **BOOLEAN**: wahr oder falsch.

**PRIMARY KEY** (Primärschlüssel) kennzeichnet die Spalte, die eine Zeile eindeutig bestimmt, hier `id`. Kein Wert darf zweimal vorkommen.

<TryThis>

- Klick auf **Abfrage ändern** und füge eine Spalte `helpful INTEGER` hinzu. Wo taucht sie in der neuen Tabelle auf?
- Ersetze `VARCHAR(200)` durch `TEXT`. Was ändert sich unter dem Spaltennamen?
- Entferne `PRIMARY KEY`. Was verschwindet?

</TryThis>

## Füllen und lesen

Eine neue Tabelle ist leer, du füllst sie also wie gewohnt mit INSERT. Spalten, die du weglässt, werden NULL. Das Feld
legt die Tabelle an, fügt zwei Rezensionen ein und liest sie wieder aus:

<SqlPanel snippet={fill} fresh />

Du bekommst ein Ergebnis pro Anweisung. Das letzte zeigt Rezension 1 vollständig und Rezension 2 mit NULL überall, wo
du nichts angegeben hast. (Die `id` geben wir selbst an; das INSERT-Modul hat gezeigt, was passiert, wenn du sie weglässt.)

## Die Typen in Aktion

Hier eine Tabelle mit einer Dezimal- und einer Wahrheitswert-Spalte. Der Preis `12.345` hat drei Nachkommastellen, die Spalte erlaubt zwei:

<SqlPanel snippet={types} fresh />

PostgreSQL rundet auf `12.35` und zeigt den Wahrheitswert als `true`. SQLite speichert `12.345` so, wie es dasteht, und zeigt den Wahrheitswert als `1`. Ein Wert mit zu vielen Stellen vor dem Komma,
etwa `12345.67` in `NUMERIC(6, 2)`, wird dort mit `numeric field overflow` abgelehnt.

## Ein Name nur einmal

Eine Tabelle mit einem schon vergebenen Namen anzulegen ist ein Fehler und ändert nichts:

<SqlPanel snippet={exists} fresh />

Soll ein Skript funktionieren, egal ob die Tabelle schon existiert, schreib **IF NOT EXISTS**. Die Anweisung tut dann
nichts, wenn die Tabelle da ist, und die alte Tabelle behält ihre Zeilen:

<SqlPanel snippet={ifNot} fresh />

## Wozu ein Primärschlüssel

Ohne Primärschlüssel hindert dich nichts daran, dieselbe Id zweimal einzufügen. Die Tabelle nimmt beide Zeilen an. Mit `id INTEGER PRIMARY KEY` würde das zweite INSERT scheitern.

<SqlPanel snippet={noKey} fresh />

## Eine Tabelle entfernen: DROP TABLE

**DROP TABLE** löscht eine Tabelle samt Zeilen, Spalten und Regeln. Das ist nicht dasselbe wie DELETE, das nur die Zeilen entfernt und die leere Tabelle stehen lässt. Danach ist die Tabelle endgültig weg:

<SqlPanel snippet={drop} fresh />

Das letzte SELECT schlägt fehl, weil `scratch` nicht mehr existiert. Auch das Löschen einer Tabelle, die es nicht gibt, ist ein Fehler, außer du schreibst **IF EXISTS**:

<SqlPanel snippet={dropIf} fresh />

<TryThis>

- Ersetze im DROP-Feld alles durch `DROP TABLE books`. Was hält dich auf? (Tipp: Welche Tabellen zeigen auf `books`?)
- Füge im Feld, das `reviews` füllt, ein drittes INSERT mit wieder `id` 1 ein. Was passiert, und warum?

</TryThis>

**Dialekt-Hinweis:** Die Grundlagen sind in allen drei Dialekten gleich. Die Typen werden unterschiedlich ernst
genommen. PostgreSQL und MySQL kennen eine feste Liste von Typen und lehnen einen erfundenen ab. SQLite akzeptiert jeden Namen und nutzt ihn nur als Hinweis:

<SqlPanel snippet={widget} fresh />

SQLite legt die Tabelle mit dem Typ `WIDGET` an; PostgreSQL antwortet `type "widget" does not exist`. Ebenso lehnen
PostgreSQL und MySQL Text ab, der länger ist als `VARCHAR(3)` erlaubt, während SQLite die Länge ignoriert:

<SqlPanel snippet={tooLong} fresh />

Welche Spalten eine Tabelle haben sollte und wie du Daten auf mehrere Tabellen verteilst, ist Thema von Kapitel 13.

**Fazit:** `CREATE TABLE name (spalte typ, …)` legt eine neue, leere Tabelle an; eine PRIMARY-KEY-Spalte bestimmt jede
Zeile eindeutig. `IF NOT EXISTS` und `IF EXISTS` machen ein Skript zweimal ausführbar. `DROP TABLE` entfernt eine Tabelle
komplett samt Zeilen. SQLite behandelt Typen als Hinweise; PostgreSQL und MySQL erzwingen sie.
