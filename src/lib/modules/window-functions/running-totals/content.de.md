<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const ties = 'SELECT order_id, book_id, quantity, SUM(quantity) OVER (ORDER BY order_id) AS copies_so_far FROM order_items';
	const rowsFrame = 'SELECT order_id, book_id, quantity, SUM(quantity) OVER (ORDER BY order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS copies_so_far FROM order_items';
	const moving = 'SELECT id, hired_on, salary, AVG(salary) OVER (ORDER BY hired_on ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) AS smooth FROM employees';
	const nth = 'SELECT customer_id, id, ordered_on, COUNT(*) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS nth_order FROM orders';
	const lastValue = 'SELECT id, title, LAST_VALUE(title) OVER (ORDER BY id) AS last_title FROM books';
	const lastFixed = 'SELECT id, title, LAST_VALUE(title) OVER (ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_title FROM books';
</script>

Im letzten Modul hat eine Aggregatfunktion mit `OVER ()` oder `PARTITION BY` jeder Zeile dieselbe Zahl
gegeben: die Summe ihrer ganzen Gruppe. Setzt du ein **ORDER BY in OVER**, ändert sich das. Die Funktion
schaut nicht mehr auf alle Zeilen der Partition, sondern nur auf die Zeilen vom Anfang bis zur
**aktuellen Zeile**. Das ist eine **laufende Summe**: Wie viele Exemplare haben wir bisher verkauft?

<StepPlayer sql={examples.running} start="window" />

Im OVER-Schritt stehen die Zeilen in der Reihenfolge des Fensters: erst nach `order_id`, dann nach
`book_id`. Die Spalte `copies_so_far` zählt in jeder Zeile eine Zeile mehr dazu: 1, dann 1 + 2 = 3, dann
3 + 1 = 4 und so weiter. Die letzte Zeile zeigt 33, die Zahl aller Exemplare in allen Bestellungen. Die
Fensterfunktion hat keine Zeile entfernt, alle 26 Bestellpositionen sind noch da.

## Gleichstände: Der Standard-Frame schließt Peers ein

Sortiere nur nach `order_id` und sieh dir Bestellung 1 an, die zwei Positionen hat:

<SqlPanel snippet={ties} />

Beide Zeilen von Bestellung 1 zeigen 3, nicht erst 1 und dann 3. Bei Bestellung 3 passiert dasselbe (drei
Positionen, alle 8). Der Grund: Standardmäßig reicht das Fenster vom Anfang bis zur aktuellen Zeile **und
bis zu allen Zeilen, die im ORDER BY gleichauf mit ihr liegen**. Diese Zeilen sind die _Peers_ der
aktuellen Zeile. Beide Positionen von Bestellung 1 haben dieselbe `order_id`, also sieht jede die andere.

Es gibt zwei Auswege. Entweder sortierst du vollständig wie im ersten Beispiel
(`ORDER BY order_id, book_id`), sodass keine zwei Zeilen gleichauf liegen. Oder du sagst mit einem
ausdrücklichen **Frame**, was du meinst:

<SqlPanel snippet={rowsFrame} />

`ROWS` zählt echte Zeilen und sucht keine Peers. Bestellung 1 liefert jetzt 1 und dann 3. Welche ihrer
beiden Positionen zuerst kommt, bleibt allerdings der Datenbank überlassen, vollständig zu sortieren ist
also weiterhin die sicherere Gewohnheit.

## Der Frame: Welche Zeilen um die aktuelle?

Der Teil nach `ROWS` ist der **Frame**. `BETWEEN … AND …` nennt die erste und die letzte Zeile des Fensters
relativ zur aktuellen Zeile: `n PRECEDING` sind n Zeilen davor, `CURRENT ROW` ist die Zeile selbst und
`n FOLLOWING` sind n Zeilen danach. `UNBOUNDED PRECEDING` und `UNBOUNDED FOLLOWING` bedeuten die erste und
die letzte Zeile der Partition.

Mit einem Frame, der eine Zeile nach jeder Seite reicht, bekommst du einen **gleitenden Durchschnitt**: Er
glättet eine Reihe, indem er jeden Wert mit seinen Nachbarn mittelt.

<SqlPanel snippet={moving} />

Die Mitarbeiter sind nach Einstellungsdatum sortiert. Die erste Zeile hat nur einen Nachbarn (davor gibt es
keine Zeile), ihr Frame hat also zwei Zeilen: der Durchschnitt von 6200 und 4300 ist 5250. Bei der letzten
Zeile ist es genauso: der Durchschnitt von 2700 und 2600 ist 2650. Alle Zeilen dazwischen mitteln drei
Gehälter.

## Für jede Gruppe neu beginnen

Kombinierst du die laufende Summe mit `PARTITION BY`, beginnt sie in jeder Partition von vorn:

<SqlPanel snippet={nth} />

Ein `COUNT(*)`, das Zeile für Zeile wächst, ist ein Zähler: die 1., 2., 3. Bestellung jedes Kunden. Die
Kunden 1, 2 und 7 haben drei Bestellungen und kommen deshalb bis 3. Kein Kunde hat zwei Bestellungen am
selben Tag, es gibt hier also keine Gleichstände.

## Die LAST_VALUE-Falle

`LAST_VALUE(x)` soll den letzten Wert des Fensters liefern. Probier es aus:

<SqlPanel snippet={lastValue} />

Jede Zeile gibt **ihren eigenen Titel** zurück. Das ist wieder der Standard-Frame: Er endet an der aktuellen
Zeile, die letzte Zeile des Frames ist also immer die aktuelle. Um das echte Ende zu sehen, machst du den
Frame weiter:

<SqlPanel snippet={lastFixed} />

Jetzt zeigt jede Zeile „The Weather Book“, den Titel von Buch 16, dem letzten der Tabelle.

<TryThis>

- Zeige die laufende Summe des Umsatzes pro Bestellposition: `SUM(quantity * unit_price) OVER (ORDER BY order_id, book_id)`.
- Berechne eine gleitende Summe über drei Bestellpositionen: die aktuelle und die zwei davor
  (`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`), über `quantity`.
- Bilde eine laufende Summe der Gehälter nach Einstellungsdatum. Was sagt der letzte Wert aus?
- Nimm das `ROWS`-Beispiel mit nur `ORDER BY order_id` und ersetze `ROWS` durch `RANGE`. Was ändert sich
  bei Bestellung 1?

</TryThis>

**Dialekt-Hinweis:** Laufende Summen und `ROWS`-Frames funktionieren in PostgreSQL, SQLite (ab 3.25) und
MySQL (ab 8.0) gleich, auch der Standard-Frame mit seinen Peers und die `LAST_VALUE`-Falle.

**Zum Mitnehmen:** Mit `ORDER BY` in `OVER` wird eine Aggregatfunktion zur laufenden Summe über die Zeilen
bis zur aktuellen, und Gleichstände teilen sich einen Wert. Ein Frame wie `ROWS BETWEEN 1 PRECEDING AND 1
FOLLOWING` legt genau fest, welche Zeilen benutzt werden. Damit bekommst du gleitende Durchschnitte, und
`LAST_VALUE` sieht das Ende der Partition.
