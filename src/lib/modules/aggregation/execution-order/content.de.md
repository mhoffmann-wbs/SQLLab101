<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Du schreibst eine Abfrage mit SELECT am Anfang. Die Datenbank **führt** sie aber nicht mit SELECT am
Anfang **aus**. Jetzt, wo du jede Klausel kennst, hier eine Abfrage, die fast alle benutzt. Für jede
Kategorie mit Büchern auf Lager: Wie viele Bücher sind es, und was kosten sie im Schnitt? Nur Kategorien
mit mindestens zwei Büchern, die größte zuerst, höchstens drei.

<StepPlayer sql={examples.everything} start="from" />

Geh sie von Anfang an durch und beobachte, wie sich die Tabelle bei jedem Schritt verändert. Die
Reihenfolge, die du siehst, ist die Reihenfolge, in der die Datenbank arbeitet:

1. **FROM** wählt die Tabelle: 16 Bücher.
2. **WHERE** entfernt einzelne Zeilen: die ausverkauften Bücher. 13 bleiben.
3. **GROUP BY** sortiert die Zeilen in Gruppen, eine pro Kategorie.
4. **HAVING** entfernt ganze Gruppen: Die Kategorie mit nur einem übrigen Buch verschwindet.
5. **SELECT** berechnet die Ausgabespalten, eine Zeile pro Gruppe, samt Aggregaten und Aliassen.
6. **DISTINCT** (hier nicht benutzt) würde doppelte Ergebniszeilen entfernen.
7. **ORDER BY** sortiert die Ergebniszeilen.
8. **LIMIT** schneidet die Liste ab.

Die Reihenfolge, in der du schreibst, ist eine andere: `SELECT … FROM … WHERE … GROUP BY … HAVING …
ORDER BY … LIMIT`. SELECT steht zuerst auf der Seite, läuft aber als Fünftes. Alles, was „wo geht was“
betrifft, folgt daraus.

## Was die Reihenfolge erklärt

**WHERE kann keine Aggregate benutzen.** Im WHERE-Schritt gibt es noch keine Gruppen, also keine Anzahl und
keinen Durchschnitt zum Prüfen. Deshalb muss es HAVING geben.

**WHERE kann keinen Alias aus SELECT benutzen.** Der Alias entsteht in Schritt 5, aber WHERE ist schon in
Schritt 2 gelaufen. **ORDER BY kann es**, weil es nach SELECT läuft: Im Beispiel benutzt `ORDER BY n DESC`
den Alias **n**. Probier das Erste aus:

<SqlPanel snippet="SELECT title, price * 2 AS doubled FROM books WHERE doubled > 40" />

**Jede Klausel sieht nur das Ergebnis der vorherigen.** Nach GROUP BY sind nur noch die gruppierten
Spalten und Aggregate übrig. Deshalb kann SELECT keinen Titel neben einer Kategorie zeigen.

<TryThis>

- Klicke auf **Abfrage ändern** und entferne das WHERE. Welche Kategorie kommt zurück, und was passiert
  mit der Anzahl von Kategorie 2?
- Ändere `LIMIT 3` in `LIMIT 2`. Welche Gruppe wird abgeschnitten? Sieh dir die Reihenfolge nach Schritt 7
  an.
- Ändere `HAVING COUNT(*) >= 2` in `>= 5`. Wie viele Gruppen sind vor ORDER BY noch übrig?
- Benutze in ORDER BY den Alias `avg_price` statt `n`. Funktioniert das? Warum klappt es hier, aber nicht
  in WHERE?

</TryThis>

Führe es selbst auf der echten Datenbank aus:

<SqlPanel snippet={examples.everything} />

**Dialekt-Hinweis:** Die Reihenfolge ist überall gleich, aber die Datenbanken setzen sie unterschiedlich
streng durch. SQLite ist großzügig und akzeptiert in WHERE einen Alias aus SELECT, wenn er für einen
gewöhnlichen Ausdruck steht (das Panel oben läuft in SQLite). PostgreSQL und MySQL lehnen das ab. Bei
HAVING lehnt PostgreSQL einen Alias ab, SQLite und MySQL akzeptieren ihn. Die sichere Gewohnheit ist in
allen dreien dieselbe: Benutze den Alias nur in ORDER BY, und schreibe in WHERE und HAVING den Ausdruck
aus.

**Zum Mitnehmen:** SQL führt FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT in genau
dieser Reihenfolge aus, nicht in der Reihenfolge, in der du schreibst. Eine Klausel kann nur benutzen, was
die früheren Schritte erzeugt haben.
