<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Preise, Bestände, Summen: Die meisten Tabellen sind voller Zahlen, und oft brauchst du sie in anderer
Form. Was kostet jedes Buch mit 19 % Mehrwertsteuer?

<StepPlayer sql={examples.gross} start="result" />

Sieh dir die Spalte **gross** an. `price * 1.19` ergibt eine Zahl mit vielen Nachkommastellen, und
**ROUND(x, 2)** kürzt sie auf 2. Der zweite Wert ist die Anzahl der Nachkommastellen, die du behältst.
`ROUND(x)` allein rundet auf eine ganze Zahl. „The Weather Book“ hat keinen Preis, also ist auch sein
Bruttopreis NULL: Eine Berechnung mit NULL ergibt NULL.

## Teilen: ganze Zahlen oder Dezimalzahlen?

Wie viele Kartons mit je 4 Exemplaren kannst du aus dem Bestand füllen?

<StepPlayer sql={examples.boxes} start="result" />

Vergleiche die beiden neuen Spalten. `stock / 4` teilt zwei ganze Zahlen, und PostgreSQL und SQLite
liefern dann wieder eine ganze Zahl: 7 / 4 ist 1, der Rest fällt weg. Das ist die Zahl der **vollen**
Kartons. In `stock / 4.0` steckt eine Dezimalzahl, deshalb behält die Antwort ihre Nachkommastellen: 1.75.
Willst du Dezimalstellen, mach eine Seite zur Dezimalzahl.

## CAST: den Typ ändern

**CAST(wert AS typ)** wandelt einen Wert in einen anderen Typ um. Hier ein Preis als ganze Zahl:

<StepPlayer sql={examples.whole} start="result" />

In welchem Dialekt bist du? Stell ihn im Header um und beobachte die Spalte **whole**. Bei „The Silent
Shore“ (14.90) liefern PostgreSQL und MySQL 15, weil sie auf die nächste ganze Zahl runden. SQLite liefert
14: Es schneidet die Nachkommastellen ab. Derselbe CAST, zwei verschiedene Antworten. Meinst du „runden“,
schreib selbst `ROUND()`, dann kommt überall dasselbe heraus.

## Noch eine Falle: das Runden selbst

„Numbers in the Rain“ kostet 22.50. Der Bruttopreis ist 22.50 * 1.19 = 26.775, genau zwischen 26.77 und
26.78. Stell im ersten Beispiel den Dialekt um und beobachte diese Zeile: PostgreSQL und MySQL zeigen
26.78, SQLite zeigt 26.77. Sie rechnen unterschiedlich: PostgreSQL und MySQL nutzen exakte
Dezimalzahlen, SQLite nutzt binäre Gleitkommazahlen, die 26.775 nicht genau speichern können. Einige
andere Zeilen weichen genauso ab.

<TryThis>

- Ändere `ROUND(price * 1.19, 2)` in `ROUND(price * 1.19)`. Was verschwindet?
- Teile im Karton-Beispiel durch 5 statt 4.
- Schreibe `stock / 4.0` als `stock * 1.0 / 4`. Kommen noch Dezimalstellen heraus?
- Stell den Dialekt um und sieh dir die Spalte **whole** noch einmal an. Welche Bücher unterscheiden sich?

</TryThis>

Du kannst es auf der echten Datenbank ausführen:

<SqlPanel
snippet={{
		sql: 'SELECT title, price, ROUND(price * 1.19, 2) AS gross FROM books WHERE id IN (2, 5, 8)',
		features: ['roundFloat']
	}}
/>

## Unterschiede zwischen den Dialekten

Drei Unterschiede dieser Seite an einem Ort. Teilen ganzer Zahlen:

<SqlPanel
snippet={{
		sql: examples.boxes,
		mysqlEquivalent: 'SELECT title, stock, ROUND(stock / 4.0, 4) AS boxes, ROUND(stock / 4.0, 4) AS exact FROM books',
		features: ['integerDivision']
	}}
/>

CAST von Dezimalzahl zu ganzer Zahl:

<SqlPanel snippet={examples.whole} />

**Dialekt-Hinweis:** In MySQL ergibt `/` immer eine Dezimalzahl, die Division ohne Rest heißt dort `DIV`.
MySQL schreibt `CAST(x AS SIGNED)`, wo die anderen `INTEGER` schreiben. Bei Geldbeträgen behalten PostgreSQL
und MySQL exakte Dezimalzahlen; SQLite nicht, deshalb können winzige Rundungsunterschiede auftauchen.
PostgreSQL zeigt den Preis außerdem mit zwei Nachkommastellen (14.90), SQLite mit 14.9.

**Zum Mitnehmen:** `ROUND(x, n)` behält n Nachkommastellen. Zwei ganze Zahlen zu teilen kann die
Nachkommastellen abschneiden, nimm also eine Dezimalzahl, wenn du sie brauchst. CAST ändert den Typ, rundet
oder schneidet aber je nach Dialekt ab.
