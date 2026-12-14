<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Bisher hat jede Abfrage für jede behaltene Zeile eine Ergebniszeile geliefert. Oft willst du aber nur eine
einzige Antwort: Wie viele Bücher gibt es, wie viele Exemplare sind auf Lager, was kostet das günstigste?
**Aggregatfunktionen** nehmen viele Zeilen und liefern **einen Wert**: `COUNT`, `SUM`, `AVG`, `MIN` und
`MAX`.

<StepPlayer sql={examples.stats} start="select" />

Hier gibt es kein WHERE, die Datenbank behält also alle 16 Bücher. Sieh dir den SELECT-Schritt an: 16
Zeilen gehen hinein, genau eine kommt heraus. **books** zählt die Zeilen, **copies** addiert den Bestand,
**cheapest** und **dearest** nehmen den kleinsten und den größten Preis.

## `COUNT(*)` und `COUNT(column)` sind nicht dasselbe

`COUNT(*)` zählt Zeilen. `COUNT(price)` zählt nur die Zeilen, in denen price einen Wert hat. Alle
Aggregate außer `COUNT(*)` überspringen NULL:

<StepPlayer sql={examples.counts} start="select" />

Alle 16 Bücher werden gezählt, aber nur 15 haben einen Preis: „The Weather Book“ hat keinen. Und nur 15
haben eine Kategorie: „Untitled Draft“ hat keine. Willst du die Zeilen zählen, die in einer Spalte einen
Wert haben, zähle diese Spalte.

## Auch der Durchschnitt ignoriert NULL

<StepPlayer sql={examples.average} start="result" />

`AVG(price)` addiert die 15 Preise und teilt durch **15**, nicht durch 16. Das Buch ohne Preis zählt nicht
als Preis 0, es kommt im Durchschnitt gar nicht vor. Dasselbe gilt für `SUM`, `MIN` und `MAX`. Sind alle
Werte NULL oder gibt es keine Zeilen, liefern sie NULL. Nur `COUNT` liefert dann 0.

<TryThis>

- Klicke auf **Abfrage ändern** und ergänze im ersten Beispiel `MAX(stock)`. Welche Zahl erwartest du?
- Vergleiche `COUNT(*)` mit `COUNT(DISTINCT category_id)`. Wie viele verschiedene Kategorien benutzen die
  Bücher?
- Ergänze die erste Abfrage um `WHERE price > 15`. Welche Zahlen ändern sich, und warum?
- Rechne von Hand: die Summe aller Preise geteilt durch 16. Kommt dasselbe heraus wie bei `AVG(price)`?

</TryThis>

Führe es selbst auf der echten Datenbank aus:

<SqlPanel snippet={examples.stats} />

## Aggregate funktionieren nicht in WHERE

Vielleicht willst du die Bücher, die mehr kosten als der Durchschnitt. Es liegt nahe, es so zu schreiben,
aber die Datenbank lehnt es ab. Führe es aus und lies die Fehlermeldung:

<SqlPanel snippet="SELECT title FROM books WHERE price > AVG(price)" />

WHERE entscheidet, welche Zeilen in die Berechnung kommen, und läuft deshalb, bevor ein Aggregat
berechnet werden kann. Die nächsten beiden Module zeigen, wo der Filter auf ein Aggregat stattdessen
hingehört.

**Dialekt-Hinweis:** PostgreSQL gibt `AVG` mit vielen Nachkommastellen aus, SQLite als normale
Dezimalzahl. Mit `ROUND(…, 2)` drumherum stimmen beide überein.

<SqlPanel snippet={examples.average} />

**Zum Mitnehmen:** Ein Aggregat macht aus vielen Zeilen einen Wert. `COUNT(*)` zählt Zeilen; alle anderen
Aggregate (und `COUNT(column)`) ignorieren NULL. In WHERE kannst du kein Aggregat benutzen.
