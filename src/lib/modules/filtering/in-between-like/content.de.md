<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Manche Bedingungen sind so häufig, dass SQL dafür eine Kurzform hat: eine Werteliste (**IN**), einen Bereich
(**BETWEEN**) und ein Textmuster (**LIKE**).

## IN: einer von mehreren Werten

Du könntest mehrere OR schreiben. `IN` sagt dasselbe auf einen Schlag:

<StepPlayer sql={examples.inList} start="where" />

Das liefert dieselben acht Bücher wie `WHERE category_id = 1 OR category_id = 3`:

<SqlPanel snippet={examples.orList} />

Das Buch ohne Kategorie („Untitled Draft“) fehlt im Ergebnis: NULL steht in keiner Liste. Mit `NOT` davor
bekommst du das Gegenteil: `NOT IN`. Aber Vorsicht: Auch dort fliegen Zeilen mit NULL raus.

<StepPlayer sql={examples.notIn} start="where" />

Lucas Martin und Jonas Weber haben keine Stadt, also kann die Datenbank nicht sagen, dass ihre Stadt weder
Berlin noch London ist. Beide fehlen im Ergebnis.

## BETWEEN: ein Bereich, Grenzen eingeschlossen

`x BETWEEN a AND b` bedeutet `x >= a AND x <= b`. **Beide Grenzen zählen mit**:

<StepPlayer sql={examples.between} start="where" />

Die Bücher von 2015 und von 2020 sind im Ergebnis. Das `AND` gehört hier zu BETWEEN, es ist keine zweite
Bedingung. BETWEEN funktioniert mit Zahlen, Text und Datumswerten. Ein Datum schreibst du als Text in der
Form `'JJJJ-MM-TT'`, also zum Beispiel `'2024-03-01'`:

<StepPlayer sql={examples.dates} start="where" />

## LIKE: ein Muster finden

`LIKE` vergleicht Text mit einem Muster. Zwei Zeichen sind besonders: `%` steht für beliebig viele Zeichen
(auch keines), `_` steht für genau ein Zeichen.

<StepPlayer sql={examples.like} start="where" />

`'The%'` heißt „beginnt mit The“. `'%glass%'` heißt „enthält glass“ an beliebiger Stelle. Mit `_` legst du die
Position fest: `'_a%'` heißt „zweiter Buchstabe ist a, der Rest ist egal“.

<StepPlayer sql={examples.underscore} start="where" />

`NOT LIKE` liefert den Rest:

<SqlPanel snippet={examples.notLike} />

<TryThis>

- Ändere die IN-Liste auf `(1, 2, 3, 4)`. Welches Buch fehlt immer noch, und warum?
- Finde die Bücher ab 2022 mit `BETWEEN 2022 AND 2025`. Wie viele sind es?
- Suche mit `LIKE '%Glass%'` und dann mit `LIKE '%glass%'`. Wechsle den Dialekt. Ändert sich das Ergebnis?
- Welche Autorinnen und Autoren haben einen Vornamen, der auf `o` endet? Nimm `LIKE '%o %'` (nach dem Vornamen folgt ein Leerzeichen). Was ist anders als bei `LIKE '%o'`?
- Finde die Bestellungen aus der zweiten Jahreshälfte 2024 mit BETWEEN und zwei Datumswerten.

</TryThis>

**Dialekt-Hinweis:** Ob `LIKE` Groß- und Kleinschreibung ignoriert, hängt von der Datenbank ab. In PostgreSQL findet
`'%glass%'` nichts, weil die Titel `Glass` mit großem G enthalten. In SQLite und MySQL findet dieselbe Abfrage
zwei Bücher. PostgreSQL hat `ILIKE` für eine Suche ohne Groß-/Kleinschreibung. Die anderen beiden kennen
`ILIKE` nicht, aber ihr `LIKE` ignoriert sie ohnehin.

<SqlPanel
snippet={{
		sql: "SELECT title FROM books WHERE title LIKE '%glass%'",
		postgres: "SELECT title FROM books WHERE title ILIKE '%glass%'",
		features: ['caseInsensitiveLike']
	}}
/>

**Fazit:** `IN` prüft eine Liste, `BETWEEN` einen Bereich inklusive beider Grenzen, `LIKE` ein Muster mit `%` und
`_`. Mit `NOT` bekommst du das Gegenteil, und denk daran: NULL passt nie.
