<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const partial = String.raw`INSERT INTO customers (id, name, country, joined_on)
VALUES (11, 'Ella Moss', 'UK', '2025-01-10');
SELECT * FROM customers WHERE id = 11`;
	const noName = 'INSERT INTO categories (id) VALUES (6)';
	const dupId = "INSERT INTO categories (id, name) VALUES (5, 'Travel')";
	const noId = {
		sql: "INSERT INTO categories (name) VALUES ('Travel'); SELECT * FROM categories",
		features: ['autoId']
	};
	const copy = {
		sql: String.raw`INSERT INTO books (id, title, author_id, category_id, published_year, price, stock)
SELECT id + 16, title || ' (2nd ed.)', author_id, category_id, 2026, price, 0
FROM books
WHERE published_year < 2010;
SELECT id, title, price, stock FROM books WHERE id > 16`,
		mysql: String.raw`INSERT INTO books (id, title, author_id, category_id, published_year, price, stock)
SELECT id + 16, CONCAT(title, ' (2nd ed.)'), author_id, category_id, 2026, price, 0
FROM books
WHERE published_year < 2010;
SELECT id, title, price, stock FROM books WHERE id > 16`,
		features: ['concat']
	};
	const fit = {
		sql: String.raw`INSERT INTO books (id, title, author_id, category_id, published_year, price, stock)
VALUES (17, 'Tide Tables', 1, 1, 2026, 12.345, 5);
SELECT id, price FROM books WHERE id = 17`,
		features: ['typeCheck']
	};
</script>

Bisher hast du Daten nur gelesen. **INSERT** ist die erste Anweisung, die sie verändert: Sie fügt einer Tabelle
neue Zeilen hinzu. Du nennst die Tabelle, die Spalten, die du füllen willst, und pro neuer Zeile eine Liste
von Werten.

<StepPlayer sql={examples.shelves} start="insert" />

Der erste Schritt, **values**, zeigt die beiden neuen Zeilen genau so, wie du sie getippt hast. Der nächste
setzt sie ans Ende von `categories` und markiert sie als neue Zeilen, und der letzte zeigt die Tabelle danach:
sieben Regale statt fünf. Die Werte werden den Spalten **nach Position** zugeordnet: Der erste Wert kommt in
die erste Spalte der Liste, der zweite in die zweite. Deshalb schreibst du die Spaltenliste immer dazu:
`(id, name)`.

Mehrere Zeilen schreibst du in eine Anweisung, als mehrere Listen nach VALUES, durch Kommas getrennt. Die
Datenbank meldet, wie viele Zeilen sie hinzugefügt hat: hier 2.

<TryThis>

- Klicke auf **Abfrage ändern** und füge eine dritte Zeile hinzu, `(8, 'Music')`. Wie viele Zeilen hat die Tabelle jetzt?
- Vertausche die beiden Werte der ersten Zeile: `('Travel', 6)`. Was geht schief, und warum?
- Lass die Spaltenliste weg: `INSERT INTO categories VALUES (6, 'Travel')`. Das funktioniert, aber was passiert, wenn später jemand eine Spalte zur Tabelle hinzufügt?

</TryThis>

## Spalten weglassen

Du musst nicht jede Spalte füllen. Eine Spalte, die nicht in deiner Liste steht, bekommt ihren **Standardwert**,
und ohne deklarierten Standardwert ist das NULL. Ein neuer Kunde ohne E-Mail und Stadt ist völlig in Ordnung,
weil die Tabelle dort NULL erlaubt:

<SqlPanel snippet={partial} fresh />

Das Ergebnis zeigt den neuen Kunden mit leeren (NULL) Spalten `email` und `city`. Jeder Lauf dieses Panels
beginnt mit den Originaldaten, du kannst es also beliebig oft ausführen: Die Lessons-Datenbank wird nie
verändert.

## Wenn die Datenbank Nein sagt

Die Regeln der Tabelle (Kapitel 12 zeigt, wie du sie festlegst) werden für jede neue Zeile geprüft. Verletzt
eine Zeile eine Regel, schlägt die **ganze Anweisung** fehl, und nichts wird hinzugefügt. Probiere diese
beiden:

<SqlPanel snippet={noName} fresh />

`categories.name` ist als NOT NULL deklariert, und die Anweisung hat die Spalte weggelassen. Also lehnt die
Datenbank die Zeile ab.

<SqlPanel snippet={dupId} fresh />

Eine Kategorie mit `id` 5 (Poetry) gibt es schon, und ein Primärschlüssel muss eindeutig sein. Dasselbe passiert
bei einer UNIQUE-Spalte wie `categories.name`: Probiere `(6, 'Poetry')`. Du löst das Problem mit einem anderen
Wert oder, wenn du stattdessen die vorhandene Zeile aktualisieren willst, mit einem Upsert (ein späteres Modul).

Und was ist mit der `id` selbst? Lass sie weg und sieh, was dein Dialekt macht:

<SqlPanel snippet={noId} fresh />

## Das Ergebnis einer Abfrage einfügen

Statt VALUES kannst du ein **SELECT** schreiben. Jede Zeile, die die Abfrage liefert, wird eine neue Zeile. Die
Spalten des SELECT werden wieder nach Position der Spaltenliste zugeordnet. Hier bekommen die beiden Bücher, die
vor 2010 erschienen sind, eine zweite Auflage: neue ids, ein neuer Titel, das Jahr 2026 und noch kein Bestand.

<SqlPanel snippet={copy} fresh />

Es wurden zwei Zeilen hinzugefügt (die ids 21 und 25, weil die kopierten Bücher die ids 5 und 9 hatten).
**Gewohnheit:** Führe zuerst nur den SELECT-Teil aus und sieh dir an, was er liefert. Erst wenn das genau die
Zeilen sind, die du willst, setzt du `INSERT INTO … ` davor. Das ist viel einfacher, als ein falsches INSERT
rückgängig zu machen.

<TryThis>

- Führe nur den SELECT-Teil des Panels oben aus (von `SELECT id + 16` bis zur Zeile mit `WHERE`). Siehst du die zwei Zeilen, die eingefügt würden?
- Ändere den Filter auf `published_year &lt; 2000`. Wie viele Zeilen fügt das INSERT jetzt hinzu?
- Entferne die Zeile mit `WHERE`. Wie viele Zeilen würden hinzugefügt? Warum ist es gut, dass du das vorher ansehen kannst?

</TryThis>

**Dialekt-Hinweis:** In SQLite nummeriert der INTEGER-Primärschlüssel `id` dieser Tabellen eine neue Zeile
selbst, wenn du `id` weglässt: Die neue Kategorie bekommt die 6. PostgreSQL und MySQL lehnen die fehlende id hier
ab, weil diese Tabellen keine automatisch nummerierte id deklarieren (Kapitel 12 zeigt, wie das geht). Dieselbe
Trennlinie zeigt sich bei Werten, die nicht zur Spalte passen. PostgreSQL und MySQL runden `12.345` in der
Spalte `price` auf `12.35` und lehnen `'many'` für eine Integer-Spalte wie `stock` ab, SQLite speichert beides
genau so, wie du es angibst. Führe das aus und vergleiche den Preis:

<SqlPanel snippet={fit} fresh />

**Fazit:** `INSERT INTO tabelle (spalten) VALUES (…), (…)` fügt Zeilen hinzu, die den Spalten nach Position
zugeordnet werden. Weggelassene Spalten werden NULL (oder bekommen ihren Standardwert), und eine Zeile, die eine
Regel verletzt, lässt die ganze Anweisung fehlschlagen. `INSERT … SELECT` fügt die Zeilen einer Abfrage ein,
und das SELECT solltest du dir vorher einzeln ansehen.
