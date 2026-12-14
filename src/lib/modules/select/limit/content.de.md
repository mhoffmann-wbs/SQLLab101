<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
</script>

Manchmal willst du nur einen kurzen Blick: die ersten paar Zeilen oder die Top 3 einer Liste. **LIMIT n**
behält nur die ersten n Zeilen des Ergebnisses. Es ist der allerletzte Schritt, nachdem alles andere
erledigt ist.

<StepPlayer sql={examples.firstThree} start="limit" />

**OFFSET m** überspringt m Zeilen, bevor LIMIT zu zählen beginnt. Mit beidem kannst du durch ein Ergebnis
blättern: Seite 1 ist `LIMIT 3`, Seite 2 ist `LIMIT 3 OFFSET 3`, Seite 3 ist `LIMIT 3 OFFSET 6` und so weiter.

<StepPlayer sql={examples.page2} start="limit" />

Einen Haken gibt es: „Die ersten Zeilen“ bedeutet nur etwas, wenn die Zeilen eine Reihenfolge haben. Eine
Tabelle hat keine eingebaute Reihenfolge, und ohne ORDER BY darf die Datenbank die Zeilen in beliebiger
Reihenfolge liefern. In der Praxis siehst du oft die Reihenfolge, in der sie gespeichert wurden, aber
nichts garantiert sie. Deshalb sortieren die Beispiele oben zuerst mit `ORDER BY id` (Kapitel 3 erklärt
das Sortieren). `id` ist eindeutig, also hat jede Zeile einen festen Platz und jede Seite sieht jedes Mal
gleich aus. Hier dieselbe Abfrage ohne Sortierung, nur für einen schnellen Blick brauchbar:

<StepPlayer sql={examples.unsorted} start="limit" />

Richtig stark wird LIMIT zusammen mit Sortierung: die drei teuersten Bücher. `NULLS LAST` sorgt dafür,
dass „The Weather Book“ ohne Preis nicht ganz oben landet, und `, id` entscheidet bei Gleichstand.

<SqlPanel snippet={examples.priciest} />

<TryThis>

- Klicke auf **Abfrage ändern** und ändere `LIMIT 3` in `LIMIT 5`. Welche Zeilen sind neu?
- Zeige die dritte Seite: `LIMIT 3 OFFSET 6`. Welche ids bekommst du?
- Was passiert, wenn OFFSET größer ist als die Zahl der Zeilen? Probiere `OFFSET 100`.
- Nimm `LIMIT 0`. Bekommst du trotzdem die Spaltennamen?

</TryThis>

**Dialekt-Hinweis:** PostgreSQL, SQLite und MySQL verstehen `LIMIT n OFFSET m`. Der SQL-Standard schreibt es
als `OFFSET m ROWS FETCH FIRST n ROWS ONLY`. PostgreSQL akzeptiert das, SQLite nicht (es meldet einen
Syntaxfehler), und MySQL unterstützt es ebenfalls nicht. Nimm also LIMIT, wenn deine Abfrage überall laufen soll.

<SqlPanel
snippet={{
		sql: 'SELECT id, title FROM books ORDER BY id LIMIT 3',
		postgres: 'SELECT id, title FROM books ORDER BY id FETCH FIRST 3 ROWS ONLY',
		sqlite: 'SELECT id, title FROM books ORDER BY id LIMIT 3',
		mysql: 'SELECT id, title FROM books ORDER BY id LIMIT 3'
	}}
/>

**Fazit:** LIMIT behält die ersten n Zeilen, OFFSET überspringt vorher einige. Erst ein ORDER BY macht „die ersten“ eindeutig.
