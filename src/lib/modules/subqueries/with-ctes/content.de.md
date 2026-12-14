<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const two = 'WITH totals AS (SELECT order_id, SUM(quantity * unit_price) AS total FROM order_items GROUP BY order_id), big AS (SELECT * FROM totals WHERE total > 40) SELECT o.id, o.status, b.total FROM orders o JOIN big b ON b.order_id = o.id';
</script>

Wie viele Bestellungen gibt ein Kunde im Schnitt auf? Zähle zuerst die Bestellungen pro Kunde, dann bilde
den Durchschnitt dieser Zahlen. In einem Schritt geht das nicht: `AVG(COUNT(*))` ist nicht erlaubt (siehe
Kapitel 6). Aber in zwei Schritten klappt es, denn eine Unterabfrage kann auch in **FROM** stehen. Ihr
Ergebnis ist dann eine Tabelle, die du erneut abfragen kannst, eine **abgeleitete Tabelle** (derived
table).

<StepPlayer sql={examples.derived} start="subquery" />

Zuerst kommt die innere Abfrage. Sie zählt die Bestellungen pro Kunde: 8 Kunden haben bestellt, zusammen
18 Bestellungen. Der Ergebnis-Schritt reicht diese kleine Tabelle weiter, und die äußere Abfrage bildet den
Durchschnitt ihrer Spalte `n`: 2.25 Bestellungen pro Kunde, der bestellt hat. Eine Unterabfrage in FROM
braucht einen Namen, hier `AS per_customer`.

## WITH: dem Schritt einen Namen geben

So verschachtelt liest sich die Abfrage von innen nach außen. **WITH** dreht das um: Du definierst den
Schritt zuerst, gibst ihm einen Namen und benutzt ihn dann wie eine Tabelle. Ein solcher benannter Schritt
heißt **Common Table Expression**, kurz CTE.

<StepPlayer sql={examples.perCustomer} start="subquery" />

Die erste Gruppe von Schritten gehört zu `WITH per_customer`: die Bestellungen pro Kunde zählen. Ihr
Ergebnis wird weitergereicht, und die Hauptabfrage verbindet `customers` damit, als wäre `per_customer`
eine normale Tabelle. Der WHERE-Schritt behält dann die Kunden mit mindestens 3 Bestellungen: Emma Schulz,
Liam Turner und Hannah Klein.

## Mehrere Schritte hintereinander

Mehrere CTEs trennst du mit Kommas. Eine spätere darf eine frühere benutzen:

<SqlPanel snippet={two} />

`totals` summiert jede Bestellung aus ihren Positionen, `big` behält die Summen über 40, und die
Hauptabfrage verbindet die Bestellungen mit `big`. Drei Bestellungen erscheinen: 3 (60), 7 (52.4) und 18
(51.8).

Wozu der Aufwand? Jeder Schritt hat einen Namen und einen eigenen Platz, die Abfrage liest sich von oben
nach unten, und eine Bedingung änderst du an einer Stelle. Außerdem kannst du jeden Schritt einzeln testen:
Markiere das Innere einer CTE, führe nur das aus und prüfe es, bevor du darauf aufbaust.

<TryThis>

- Schreibe eine CTE mit der Anzahl der Bücher pro Autor, verbinde sie mit `authors` und behalte nur Autoren mit mindestens 3 Büchern.
- Nutze `per_customer` wieder, um den Kunden mit den meisten Bestellungen zu finden: `WHERE n = (SELECT MAX(n) FROM per_customer)`.
- Benenne die Spalten einer CTE im Kopf um: `WITH per_customer (cid, n) AS (…)`.

</TryThis>

Führe eine abgeleitete Tabelle auf der echten Datenbank aus. Der Name `t` ist der Teil, der sich zwischen
den Dialekten unterscheidet:

<SqlPanel
snippet={{ sql: 'SELECT COUNT(*) FROM (SELECT DISTINCT country FROM authors) AS t', features: ['derivedAlias'] }}
/>

**Dialekt-Hinweis:** MySQL verlangt für jede Unterabfrage in FROM einen Namen. PostgreSQL (seit Version 16)
und SQLite erlauben, ihn wegzulassen. Immer einen zu vergeben ist die portable Gewohnheit. WITH
funktioniert in allen dreien (in MySQL seit Version 8.0). Es gibt auch rekursive CTEs (`WITH RECURSIVE`),
die dieses Modul nicht behandelt.

**Zum Mitnehmen:** Eine Unterabfrage in FROM ist eine Tabelle, die du erneut abfragen kannst, und sie
braucht einen Namen. `WITH name AS (…)` stellt diesen Schritt voran, damit sich die Abfrage von oben nach
unten liest; mehrere CTEs trennst du mit Kommas.
