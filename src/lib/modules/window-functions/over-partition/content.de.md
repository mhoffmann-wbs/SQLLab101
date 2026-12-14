<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const overAll = 'SELECT title, price, AVG(price) OVER () AS avg_all, price - AVG(price) OVER () AS diff FROM books';
	const inWhere = 'SELECT title FROM books WHERE price > AVG(price) OVER (PARTITION BY category_id)';
	const viaCte = 'WITH b AS (SELECT title, price, AVG(price) OVER (PARTITION BY category_id) AS avg_cat FROM books) SELECT title, price, avg_cat FROM b WHERE price > avg_cat';
</script>

`GROUP BY` quetscht jede Gruppe in eine Zeile. Du bekommst den Durchschnittspreis pro Kategorie, aber die
Bücher sind weg. Was, wenn du jedes Buch **und** den Durchschnitt seiner Kategorie daneben haben willst?
Setze `OVER (…)` hinter eine Aggregatfunktion, und sie wird zu einer **Fensterfunktion**: Sie wird über eine
Menge von Zeilen berechnet, das **Fenster**, aber jede Zeile bleibt erhalten und bekommt den Wert in einer
neuen Spalte.

<StepPlayer sql={examples.perCategory} start="window" />

Sieh dir den OVER-Schritt an. Die Zeilen sind nach **Partition** gruppiert, und die erste Spalte enthält den
Fensterwert: Jedes Buch der Kategorie 1 bekommt 15.06, jedes Buch der Kategorie 2 bekommt 21.47 und so
weiter. `PARTITION BY category_id` teilt die Zeilen in Partitionen auf, ähnlich wie Gruppen. Der Durchschnitt
wird innerhalb jeder Partition gebildet. Danach fügt SELECT den Wert jeder Zeile hinzu, und alle 16 Bücher
sind noch da.

Es gibt 5 Partitionen: die Kategorien 1 bis 4 und eine weitere für Buch 13, „Untitled Draft“. Es hat keine
Kategorie, und NULLs landen zusammen in einer eigenen Partition. Sein Durchschnitt ist sein eigener Preis, 8. „The Weather Book“ hat keinen Preis, AVG überspringt es wie gewohnt, und die Kategorie 2 wird über ihre
drei anderen Bücher gemittelt.

## OVER (): die ganze Tabelle ist ein Fenster

Lässt du die Klammern leer, gibt es keine Partition: Alle Zeilen bilden ein einziges Fenster.

<SqlPanel snippet={overAll} />

Jede Zeile bekommt den Durchschnittspreis aller Bücher, 16.67, und `diff` zeigt, wie weit das Buch davon
entfernt ist. Erinnerst du dich an die skalare Unterabfrage aus Kapitel 8, `price - (SELECT AVG(price) FROM
books)`? Dieselbe Idee, anders geschrieben. Spannender wird die Fensterversion, sobald du `PARTITION BY`
dazunimmst.

## Wann Fensterfunktionen laufen

Fensterfunktionen werden nach FROM, WHERE, GROUP BY und HAVING berechnet, und vor der eigentlichen
SELECT-Ausgabe, ORDER BY und LIMIT. Deshalb steht der OVER-Schritt im Player zwischen FROM und SELECT. Die
Folge: Wenn WHERE läuft, gibt es die Fensterwerte noch nicht, du kannst also nicht direkt danach filtern.

<SqlPanel snippet={inWhere} />

Das ist ein Fehler. Die Lösung: den Fensterwert zuerst in einer CTE (oder einer Unterabfrage in FROM)
berechnen und in der Abfrage darum herum filtern:

<SqlPanel snippet={viaCte} />

Die sechs Bücher über dem Durchschnitt ihrer Kategorie: „Numbers in the Rain“, „Quiet Engines“, „Bread and
Time“, „The Long Winter Market“, „Cells and Circuits“ und „The Glass Archive“. Das sind genau die Bücher
aus der korrelierten Unterabfrage in Kapitel 8, auf anderem Weg gefunden.

<TryThis>

- Zeige für jedes Buch seinen Anteil am Lagerbestand seiner Kategorie: `stock * 100.0 / SUM(stock) OVER (PARTITION BY category_id)`.
- Zeige jedes Buch mit der Anzahl der Bücher desselben Autors: `COUNT(*) OVER (PARTITION BY author_id)`.
- Zeige das Gehalt jedes Mitarbeiters neben dem höchsten Gehalt seiner `role`.
- Füge einer deiner Abfragen ein `GROUP BY` hinzu. Was sieht die Fensterfunktion jetzt, die ursprünglichen Zeilen oder die Gruppen?

</TryThis>

**Dialekt-Hinweis:** Fensterfunktionen funktionieren in PostgreSQL, SQLite (ab Version 3.25) und MySQL (ab
8.0) mit derselben Syntax. Keine der drei Datenbanken lässt dich direkt danach filtern, wie der Fehler oben
zeigt. Manche anderen Datenbanken haben dafür eine `QUALIFY`-Klausel. In PostgreSQL, SQLite und MySQL nimmst
du eine CTE oder eine Unterabfrage in FROM.

**Zum Mitnehmen:** Ein Aggregat mit `OVER (…)` wird über ein Fenster von Zeilen berechnet, ohne eine davon zu
entfernen. `PARTITION BY` teilt die Zeilen in getrennte Fenster, und `OVER ()` nimmt die ganze Tabelle.
Fensterfunktionen laufen nach WHERE und GROUP BY; um danach zu filtern, berechnest du sie zuerst in einer CTE.
