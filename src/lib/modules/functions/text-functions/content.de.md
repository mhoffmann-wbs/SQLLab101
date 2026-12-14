<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Bisher kam jeder Wert in deinem Ergebnis unverändert aus der Tabelle. Eine **Funktion** nimmt einen Wert,
macht etwas damit und gibt einen neuen zurück. Textfunktionen verändern Texte. Die bekannteste ist
**UPPER**: Sie macht aus Text Großbuchstaben. Zusammen mit **SUBSTR** entsteht ein kurzer Code für jede Autorin
und jeden Autor.

<StepPlayer sql={examples.code} start="result" />

Sieh dir die neue Spalte **code** an. Eine Funktion arbeitet **Zeile für Zeile**: Sie läuft einmal pro
Zeile und sieht nur die Werte dieser Zeile. Die Tabelle selbst bleibt, wie sie ist.

`SUBSTR(name, 1, 3)` heißt: Nimm aus `name` ab Position 1 drei Zeichen. SQL zählt Positionen ab 1, nicht
ab 0. Funktionen lassen sich verschachteln: Die innere (SUBSTR) läuft zuerst, ihr Ergebnis geht in die
äußere (UPPER).

## Die wichtigsten Textfunktionen

- `UPPER(x)` und `LOWER(x)`: Groß- oder Kleinbuchstaben
- `LENGTH(x)`: die Anzahl der Zeichen
- `SUBSTR(x, start, länge)`: ein Stück des Textes
- `REPLACE(x, alt, neu)`: ersetzt jedes `alt` durch `neu`
- `TRIM(x)`: entfernt Leerzeichen an beiden Enden

**REPLACE** eignet sich zum Aufräumen. Entferne das Wort „The “ am Anfang jedes Titels:

<StepPlayer sql={examples.shortTitle} start="result" />

Titel ohne „The “ kommen unverändert zurück, weil es nichts zu ersetzen gibt. Aus „The Silent Shore“
wird „Silent Shore“.

Du kannst auch nach einer Funktion sortieren. Welche Titel sind am längsten?

<StepPlayer sql={examples.longest} start="result" />

<TryThis>

- Ändere im ersten Beispiel `UPPER` in `LOWER`.
- Nimm die ersten 5 Buchstaben des Autorennamens: `SUBSTR(name, 1, 5)`. Was passiert bei `SUBSTR(name, 6)` (ohne dritten Wert)?
- Ersetze im Titel-Beispiel `'The '` durch `'A '`.
- Zeig jeden Autorennamen und `LENGTH(name)`. Wer hat den längsten Namen?
- Führe `SELECT TRIM('  hi  ')` aus und vergleiche es mit `SELECT LENGTH(TRIM('  hi  '))`.

</TryThis>

Du kannst es auf der echten Datenbank ausführen:

<SqlPanel snippet={examples.code} />

## Unterschiede zwischen den Dialekten

Die Grundlagen funktionieren überall, aber zwei Details unterscheiden sich. **Erstens** die ersten Zeichen
eines Textes: PostgreSQL und MySQL haben `LEFT(text, n)`, SQLite nicht, deshalb ist `SUBSTR(text, 1, n)` die
sichere Wahl. **Zweitens** zählt `LENGTH` in MySQL Bytes, nicht Zeichen. Ein „ü“ belegt zwei Bytes,
`LENGTH('Müller')` ergibt dort also 7. In MySQL zählst du Zeichen mit `CHAR_LENGTH()`. Unsere Titel
enthalten nur einfache Buchstaben, in den Daten siehst du hier deshalb keinen Unterschied.

<SqlPanel
snippet={{
		sql: 'SELECT title, SUBSTR(title, 1, 5) AS start, LENGTH(title) AS letters FROM books',
		postgres: 'SELECT title, LEFT(title, 5) AS start, LENGTH(title) AS letters FROM books',
		mysql: 'SELECT title, LEFT(title, 5) AS start, CHAR_LENGTH(title) AS letters FROM books',
		features: ['leftChars', 'textLength']
	}}
/>

Der dritte Unterschied ist das Verbinden von Texten: PostgreSQL und SQLite nutzen `||`, MySQL nutzt `CONCAT()`.

<SqlPanel
snippet={{
		sql: "SELECT name || ' (' || country || ')' AS tag FROM authors",
		mysql: "SELECT CONCAT(name, ' (', country, ')') AS tag FROM authors",
		features: ['concat']
	}}
/>

**Dialekt-Hinweis:** `UPPER`, `LOWER`, `SUBSTR`, `REPLACE` und `TRIM` funktionieren in allen drei
Dialekten. Im Zweifel nimm `SUBSTR` statt `LEFT` und denk in MySQL an `CHAR_LENGTH`.

**Zum Mitnehmen:** Eine Funktion nimmt einen Wert und liefert einen neuen, Zeile für Zeile, und du
kannst sie verschachteln. SQL zählt Textpositionen ab 1.
