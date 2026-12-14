<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Eine Tabelle hat keine eingebaute Reihenfolge. Ohne **ORDER BY** darf die Datenbank die Zeilen in beliebiger
Reihenfolge liefern, und die kann sich von Lauf zu Lauf ändern. Wenn es auf die Reihenfolge ankommt, musst du
sie verlangen.

<StepPlayer sql={examples.priceDesc} start="orderBy" />

`ORDER BY price DESC` sortiert vom höchsten zum niedrigsten Preis. `ASC` (aufsteigend, klein nach groß) ist
der Standard, du kannst es also weglassen. Bei Text bedeutet ASC von A bis Z, bei Datumswerten das älteste
zuerst. ORDER BY steht nach WHERE und vor LIMIT: Erst filtert die Datenbank, dann sortiert sie die Zeilen,
die übrig sind.

## Mehrere Sortierschlüssel

Haben zwei Zeilen denselben Wert, entscheidet der nächste Schlüssel. Jeder Schlüssel hat seine eigene Richtung:

<StepPlayer sql={examples.twoKeys} start="orderBy" />

Die Bücher sind nach Kategorie gruppiert (1, 2, 3, 4), und innerhalb jeder Kategorie steht das teuerste
Buch zuerst.

## Nach etwas sortieren, das du nicht anzeigst

Du kannst nach einer Spalte sortieren, die nicht in der SELECT-Liste steht. Geh die Abfrage unten Schritt für
Schritt durch und achte auf die zusätzliche Spalte mit der Markierung **Sortierschlüssel**: Sie legt nur die
Reihenfolge fest und fällt am Ende aus dem Ergebnis heraus.

<StepPlayer sql={examples.hiddenKey} start="orderBy" />

## Gleichstand braucht einen Tie-Breaker

Viele Bücher haben denselben Bestand. Welches der drei ausverkauften kommt zuerst? SQL verspricht dazu nichts,
und verschiedene Datenbanken machen es tatsächlich verschieden. Probier es auf den echten Datenbanken aus:
Führe die Abfrage aus, wechsle oben den Dialekt und führe sie noch einmal aus.

<SqlPanel snippet="SELECT title, stock FROM books ORDER BY stock DESC" />

Nimm eine eindeutige Spalte, meist `id`, als letzten Schlüssel dazu, und die Reihenfolge ist überall gleich:

<StepPlayer sql={examples.ties} start="orderBy" />

## Alias und Position

ORDER BY darf den Namen verwenden, den du einer Spalte mit `AS` gegeben hast. (WHERE kann das nicht, weil es
vor SELECT läuft.) Du kannst auch die Position der Spalte in der SELECT-Liste angeben, aber ein Name ist
leichter zu lesen und übersteht Änderungen an der Spaltenliste.

<StepPlayer sql={examples.alias} start="orderBy" />

<SqlPanel snippet="SELECT title, ROUND(price * 0.9, 2) AS sale FROM books WHERE price IS NOT NULL ORDER BY 2 DESC, id" />

<TryThis>

- Ändere im ersten Beispiel `DESC` in `ASC`. Was steht jetzt oben?
- Sortiere die Kundinnen und Kunden nach `country`, dann nach `joined_on DESC`.
- Ergänze im SQL-Panel unter „Gleichstand“ `, id` im ORDER BY und führe es in beiden Dialekten aus. Bleiben die Bücher mit Bestand 0 jetzt in derselben Reihenfolge?
- Sortiere das Team nach `salary DESC` und zeige mit `LIMIT 3` nur die drei Bestverdienenden.
- Sortiere die Bücher nach einer Spalte, die du nicht auswählst, zum Beispiel nach `author_id`.

</TryThis>

## Wohin kommt NULL?

„The Weather Book“ hat keinen Preis. Wenn du nach dem Preis sortierst, muss die Datenbank das NULL irgendwo
einordnen:

<StepPlayer sql={examples.nulls} start="orderBy" />

Wechsle oben den Dialekt und sieh dir den letzten Schritt an. PostgreSQL behandelt NULL als größer als jeden
Wert: Bei aufsteigender Sortierung kommt es ans Ende, bei absteigender **an den Anfang**. SQLite und MySQL
behandeln NULL als kleiner als jeden Wert: aufsteigend zuerst, absteigend zuletzt.

**Dialekt-Hinweis:** Du kannst es mit `NULLS FIRST` oder `NULLS LAST` hinter einem Sortierschlüssel selbst
festlegen. PostgreSQL und SQLite akzeptieren das. MySQL kennt es nicht. Dort sortierst du zuerst nach
`price IS NULL` (FALSE kommt vor TRUE, die NULL-Zeilen landen also hinten), das funktioniert in allen drei
Datenbanken.

<SqlPanel
snippet={{
		sql: 'SELECT title, price FROM books ORDER BY price NULLS LAST, id',
		mysql: 'SELECT title, price FROM books ORDER BY price IS NULL, price, id',
		features: ['nullOrder']
	}}
/>

**Fazit:** Ohne ORDER BY ist die Reihenfolge nicht garantiert. Gib pro Schlüssel ASC oder DESC an, nimm eine
eindeutige Spalte als letzten Schlüssel dazu und denk daran, dass es vom Dialekt abhängt, wohin NULL kommt.
