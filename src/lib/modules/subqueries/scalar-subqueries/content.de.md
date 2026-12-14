<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const diff = 'SELECT title, price, price - (SELECT AVG(price) FROM books) AS diff FROM books';
	const maxPrice = 'SELECT title, price FROM books WHERE price = (SELECT MAX(price) FROM books)';
	const manyRows = {
		sql: 'SELECT title FROM books WHERE price = (SELECT price FROM books WHERE stock = 0)',
		features: ['scalarSubqueryRows']
	};
</script>

Welche Bücher kosten mehr als der Durchschnitt? `WHERE price > AVG(price)` kannst du nicht schreiben: Wie
du in Kapitel 6 gesehen hast, sind Aggregatfunktionen in WHERE nicht erlaubt. Du kannst es aber in zwei
Schritten lösen: erst den Durchschnitt berechnen, dann vergleichen. SQL erlaubt dir, beides in einer
Abfrage zu tun. Setze eine vollständige Abfrage in Klammern, wo ein Wert erwartet wird. Das ist eine
**skalare Unterabfrage**: „skalar“ heißt, dass sie genau einen Wert liefert.

<StepPlayer sql={examples.aboveAverage} start="subquery" />

Die Unterabfrage läuft zuerst, für sich allein. Sie liefert einen Wert: den Durchschnitt der 15 bekannten
Preise, etwa 16.67 (Buch 16 hat keinen Preis, und AVG überspringt NULL). Danach vergleicht das äußere
WHERE jeden Preis mit diesem Wert. 6 Bücher bleiben übrig. „The Weather Book“ hat den Preis NULL, der
Vergleich ergibt NULL, und die Zeile wird entfernt.

## Überall, wo ein Wert passt

Eine Unterabfrage ist nicht auf WHERE beschränkt. Überall, wo ein einzelner Wert erlaubt ist, kannst du
eine einsetzen, auch in SELECT. Hier zeigt jedes Buch, wie weit sein Preis vom Durchschnitt entfernt ist:

<SqlPanel snippet={diff} />

Die Unterabfrage wird einmal berechnet, und jede Zeile benutzt dieselbe Zahl. Oder suche das teuerste
Buch:

<SqlPanel snippet={maxPrice} />

Das klappt auch, wenn sich zwei Bücher den Höchstpreis teilen: Beide kommen zurück, denn verglichen wird
mit `=` gegen das Maximum, nicht „das erste“.

<TryThis>

- Finde das günstigste Buch mit `MIN(price)`.
- Welche Mitarbeitenden in `employees` verdienen mehr als das durchschnittliche `salary`?
- Welche Bücher sind im selben Jahr erschienen wie das neueste Buch? Nimm `MAX(published_year)`.
- Lass die Klammern um die Unterabfrage weg. Was sagt die Fehlermeldung?

</TryThis>

**Dialekt-Hinweis:** Eine Unterabfrage, die als ein Wert dient, darf höchstens eine Zeile liefern. Diese
liefert drei, weil drei Bücher `stock = 0` haben:

<SqlPanel snippet={manyRows} />

PostgreSQL und MySQL melden einen Fehler. SQLite nimmt stillschweigend die erste Zeile und antwortet „A
Map of Tea“, ein Fehler bleibt so leicht unbemerkt. Meinst du eine Liste von Werten, nimm `IN`, das
nächste Modul.

**Zum Mitnehmen:** Eine skalare Unterabfrage ist eine Abfrage in Klammern, die einen Wert liefert, und sie
läuft, bevor die äußere Abfrage sie benutzt. So kannst du mit einem Aggregat vergleichen
(`price > (SELECT AVG(price) …)`), obwohl WHERE selbst keines enthalten darf. Achte darauf, dass sie
höchstens eine Zeile liefert.
