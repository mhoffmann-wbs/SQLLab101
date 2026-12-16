<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const plain = String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20)`;
	const update = {
		sql: String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20)
ON CONFLICT (id) DO UPDATE SET stock = excluded.stock;
SELECT id, title, category_id, price, stock FROM books WHERE id IN (3, 17)`,
		mysql: String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20) AS new
ON DUPLICATE KEY UPDATE stock = new.stock;
SELECT id, title, category_id, price, stock FROM books WHERE id IN (3, 17)`,
		features: ['upsert']
	};
	const nothing = {
		sql: String.raw`INSERT INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20)
ON CONFLICT (id) DO NOTHING;
SELECT id, title, stock FROM books WHERE id IN (3, 17)`,
		mysql: String.raw`INSERT IGNORE INTO books (id, title, author_id, stock)
VALUES (17, 'Tide Tables', 1, 5),
       (3, 'A Map of Tea', 3, 20);
SELECT id, title, stock FROM books WHERE id IN (3, 17)`,
		features: ['upsert']
	};
	const unique = String.raw`INSERT INTO categories (id, name)
VALUES (6, 'Poetry')
ON CONFLICT (id) DO UPDATE SET name = excluded.name`;
</script>

Stell dir vor, vom Lager kommt eine Liste mit Bestandszahlen. Manche Bücher sind neu, andere gibt es schon in
`books`. Mit einem einfachen **INSERT** müsstest du jede Zeile vorher prüfen: Gibt es diese `id` schon? Dann
UPDATE, sonst INSERT. Ein **Upsert** („update or insert“) erledigt das in einer Anweisung.

Zuerst, was ohne ihn schiefgeht. Zwei Bücher kommen an: ein neues (`id` 17) und „A Map of Tea“, das als `id` 3
schon existiert:

<SqlPanel snippet={plain} fresh />

Der Schlüssel 3 ist schon vergeben, also lehnt die Datenbank die Anweisung ab. Auch das neue Buch wird **nicht**
hinzugefügt: Eine Anweisung gilt ganz oder gar nicht, auch wenn das neue Buch in der Liste zuerst stand.

## Die Zeile aktualisieren, die im Weg steht

Mit **ON CONFLICT (id)** sagst du, welcher Schlüssel kollidieren kann, und mit **DO UPDATE SET**, was stattdessen
mit der alten Zeile passieren soll. Im SET-Teil ist `excluded` die Zeile, die du einfügen wolltest, also ist
`excluded.stock` die 20 aus der VALUES-Liste:

<StepPlayer sql={examples.update} start="conflict" />

Geh es Schritt für Schritt durch: VALUES baut die zwei neuen Zeilen, dann prüft ON CONFLICT die `id` jeder Zeile.
17 ist frei, also wird diese Zeile eingefügt; 3 ist vergeben, also wird das vorhandene Buch 3 aktualisiert. Der
INSERT-Schritt zeigt beide Änderungen in der Tabelle. Jetzt führ es selbst aus (das SELECT danach zeigt beide
Bücher):

<SqlPanel snippet={update} fresh />

Zwei Zeilen wurden geändert: Buch 17 wurde als neue Zeile eingefügt (`category_id` und `price` sind NULL, weil du
sie weggelassen hast), und Buch 3 wurde **aktualisiert**. Sein Bestand ist jetzt 20, während Titel, Preis und
Kategorie bleiben, wie sie waren, weil nur `stock` in der SET-Liste steht.

## Oder die alte Zeile behalten

Manchmal ist die richtige Antwort auf eine Kollision: Die vorhandene Zeile in Ruhe lassen. Das ist
**DO NOTHING**:

<StepPlayer sql={examples.nothing} start="conflict" />

Diesmal markiert der ON-CONFLICT-Schritt die Zeile für Buch 3 als übersprungen. Führ es selbst aus:

<SqlPanel snippet={nothing} fresh />

Jetzt wird nur das neue Buch hinzugefügt (1 Zeile geändert), und „A Map of Tea“ behält seinen Bestand von 0.
Ohne Spalte in den Klammern (`ON CONFLICT DO NOTHING`) überspringt die Datenbank eine Zeile bei jeder Kollision.
In MySQL heißt das `INSERT IGNORE`; es überspringt Zeilen auch bei anderen Arten von Fehlern, sei also
vorsichtig damit.

<TryThis>

- Ändere im Update-Panel den SET-Teil auf `stock = books.stock + excluded.stock` (in MySQL: `stock = books.stock + new.stock`). Buch 3 hatte einen Bestand von 0: Was kommt heraus, und was ist der Unterschied zur ersten Version?
- Füge `title = excluded.title` durch ein Komma getrennt zur SET-Liste hinzu und ändere den Titel von Buch 3 in der VALUES-Liste. Welche Spalten ändern sich jetzt?
- Führe das hier aus und lies den Fehler. Warum wird die Kollision bei `name` nicht behandelt, obwohl es einen Upsert gibt?

</TryThis>

<SqlPanel snippet={unique} fresh />

`ON CONFLICT (id)` behandelt nur Kollisionen bei `id`. Die neue Zeile `(6, 'Poetry')` hat eine freie id, aber die
UNIQUE-Spalte `name` kollidiert mit dem vorhandenen „Poetry“, und dieser Konflikt wird nicht abgedeckt. Der
Upsert nennt genau einen Schlüssel.

**Dialekt-Hinweis:** PostgreSQL und SQLite teilen sich die Syntax `ON CONFLICT`, und beide nennen die Zeile, die
du einfügen wolltest, `excluded`. MySQL hat kein ON CONFLICT: Du schreibst stattdessen am Ende
`ON DUPLICATE KEY UPDATE`. Es reagiert auf eine Kollision bei **jedem** Primärschlüssel oder jeder UNIQUE-Spalte,
ohne dass du eine nennst. Seit MySQL 8.0.19 kannst du der neuen Zeile einen Namen geben (`VALUES (…) AS new`)
und sie als `new.stock` lesen. Die Panels oben zeigen im MySQL-Modus den MySQL-Text, führen aber die
PostgreSQL-Version aus, weil MySQL selbst im Browser nicht läuft.
Die Schritt-für-Schritt-Ansichten folgen aber MySQLs Regeln. Schalte auf MySQL und sieh dir den INSERT-Schritt an:
MySQL meldet für den Upsert 3 betroffene Zeilen, 1 für das neue Buch und 2 für das aktualisierte.

**Fazit:** Ein einfaches INSERT schlägt fehl, wenn der Schlüssel schon existiert. `ON CONFLICT (id) DO UPDATE SET … =
excluded.…` ändert stattdessen die vorhandene Zeile (MySQL: `ON DUPLICATE KEY UPDATE`), und `DO NOTHING` lässt
sie unverändert. Nur die Spalten in der SET-Liste ändern sich.
