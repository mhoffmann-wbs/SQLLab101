<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
</script>

SELECT kann mehr, als Spalten zu kopieren. Alles, was sich aus den Werten einer Zeile berechnen lässt,
ist erlaubt: `price * 1.19` schlägt 19 % Steuer auf, `stock * price` ergibt den Wert der Exemplare im
Regal. Das nennt man einen **Ausdruck**, und die Datenbank wertet ihn für jede Zeile einmal aus.

<StepPlayer sql={examples.withTax} start="select" />

Sieh dir die neue Spalte an. Ihre Werte werden Zeile für Zeile berechnet, die gespeicherte Tabelle
bleibt völlig unverändert. „The Weather Book“ hat keinen Preis (NULL), und NULL mal irgendetwas ist
wieder NULL, also ist auch das Ergebnis NULL.

**AS** gibt der neuen Spalte einen Namen, einen **Alias**. Ohne Alias wählt die Datenbank selbst einen
Namen, und das fällt unterschiedlich aus: PostgreSQL nennt einen unbenannten Ausdruck `?column?`,
SQLite nimmt den Text des Ausdrucks (`stock * price`). Vergleiche beide Varianten:

<StepPlayer sql={examples.unnamed} start="result" />

<StepPlayer sql={examples.stockValue} start="result" />

Ein Alias gilt nur im Ergebnis. Du kannst damit auch gewöhnliche Spalten umbenennen:
`SELECT title AS book FROM books`.

Beim Teilen ist Vorsicht geboten. Sind beide Zahlen ganze Zahlen, werfen PostgreSQL und SQLite den Rest
weg: `stock / 4` zählt, wie viele volle Kartons mit je 4 Stück du füllen kannst.

<StepPlayer sql={examples.boxes} start="result" />

Stelle oben den Dialekt um und sieh dir die Spalte `boxes` noch einmal an: MySQL behält die Nachkommastellen,
`7 / 4` ergibt also `1.75` statt `1` (MySQL selbst zeigt `1.7500` an). Willst du überall Dezimalzahlen, teile durch `4.0`.

**ROUND(x, n)** rundet auf n Nachkommastellen. Du kannst einen Ausdruck in einen anderen schachteln:

<SqlPanel snippet={examples.perPerson} />

Auch Texte lassen sich verbinden. `||` klebt Zeichenketten aneinander; Zahlen wie `published_year`
werden dabei in Text umgewandelt:

<SqlPanel
snippet={{
		sql: examples.label,
		mysql: "SELECT CONCAT(title, ' (', published_year, ')') AS label FROM books",
		features: ['concat']
	}}
/>

<TryThis>

- Klicke im Steuer-Beispiel auf **Abfrage ändern** und ersetze `1.19` durch `1.07`. Welche Spalte ändert sich, welche nicht?
- Lass `AS price_with_tax` weg. Wie heißt die neue Spalte jetzt, und hängt der Name vom Dialekt ab?
- Berechne den Lagerwert: `stock * price AS stock_value`. Welche Bücher sind 0 wert, und warum ist ein Wert leer (NULL)?
- Ersetze `stock / 4` durch `stock / 4.0`. Was ändert sich in PostgreSQL und in SQLite?

</TryThis>

**Dialekt-Hinweise:** `||` verbindet Texte in PostgreSQL und SQLite. In MySQL bedeutet `||` standardmäßig
OR, dort schreibst du `CONCAT(…)`. `CONCAT` funktioniert auch in PostgreSQL und SQLite. Und die Division
zweier ganzer Zahlen liefert in PostgreSQL und SQLite eine ganze Zahl, in MySQL eine Dezimalzahl:

<SqlPanel
snippet={{
		sql: 'SELECT title, stock, stock / 4 AS boxes FROM books',
		features: ['integerDivision']
	}}
/>

**Fazit:** SELECT kann rechnen: Jeder Ausdruck wird pro Zeile ausgewertet, und AS gibt seiner Ergebnisspalte einen Namen.
