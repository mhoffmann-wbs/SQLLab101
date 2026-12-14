<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Eine Zahl für die ganze Tabelle ist ein Anfang. Meistens willst du eine Zahl **pro etwas**: Bücher pro
Kategorie, Kunden pro Land. **GROUP BY** sortiert die Zeilen in Gruppen mit gleichen Werten, und jedes
Aggregat rechnet dann einmal pro Gruppe.

<StepPlayer sql={examples.perCategory} start="groupBy" />

Sieh dir im GROUP-BY-Schritt die Spalte **Gruppe** an: Die Zeilen werden zusammengezogen, sodass alle
Bücher mit derselben `category_id` eine Nummer und eine Farbe teilen. Geh weiter zu SELECT. Jede Gruppe
wird genau **eine** Ergebniszeile, und `COUNT(*)` zählt die Zeilen dieser Gruppe.

Die letzte Gruppe sind die Bücher ohne Kategorie. NULL ist mit nichts gleich, trotzdem steckt GROUP BY
alle NULLs zu einer eigenen Gruppe zusammen: Hier ist „Untitled Draft“ das einzige Buch darin.

## Eine andere Spalte zum Gruppieren

Die Spalte, nach der du gruppierst, muss keine Zahl sein, und du kannst die Gruppen danach sortieren.
Kunden pro Land, die größte Gruppe zuerst:

<StepPlayer sql={examples.perCountry} start="groupBy" />

Deutschland hat 5 Kunden, UK 3, Frankreich und Italien je 1. Beachte, dass ORDER BY nach GROUP BY kommt: Es
sortiert die fertigen Gruppen, und deshalb darf es den Alias **customers** des Aggregats benutzen. Ohne
ORDER BY ist die Reihenfolge der Gruppen nicht festgelegt. Deine Datenbank zeigt sie womöglich in einer
anderen Reihenfolge als die Visualisierung.

Mehrere Aggregate können auf denselben Gruppen arbeiten:

<StepPlayer sql={examples.perStatus} start="select" />

Für jeden Bestellstatus bekommst du die Anzahl der Bestellungen und das früheste Bestelldatum.

<TryThis>

- Klicke auf **Abfrage ändern** und gruppiere die Bücher stattdessen nach `year`. Wie viele Gruppen gibt es?
- Gruppiere `orders` nach `customer_id`. Welcher Kunde hat die meisten Bestellungen aufgegeben?
- Ersetze im ersten Beispiel `COUNT(*)` durch `COUNT(price)`. Welche Gruppe bekommt eine kleinere Zahl,
  und warum?
- Ergänze im Kategorie-Beispiel `AVG(price)` neben der Anzahl.

</TryThis>

Führe es selbst auf der echten Datenbank aus:

<SqlPanel snippet={examples.perCategory} />

## Was du auswählen darfst

Nach dem Gruppieren hat eine Gruppe viele Zeilen, das Ergebnis aber nur eine Zeile dafür. Jede Spalte in
SELECT muss deshalb entweder **eine der gruppierten Spalten** sein oder **in einem Aggregat stehen**.
Versuch, neben der Kategorie einen Titel zu zeigen:

<SqlPanel
snippet={{
		sql: 'SELECT category_id, title FROM books GROUP BY category_id',
		features: ['bareColumns']
	}}
/>

Eine Kategorie hat mehrere Titel, und SQL weiß nicht, welchen du meinst. Willst du die Titel einer Gruppe in
einer Zelle, gibt es dafür ein Aggregat für Texte:

<SqlPanel
snippet={{
		sql: "SELECT category_id, STRING_AGG(title, ', ') AS titles FROM books GROUP BY category_id",
		sqlite: "SELECT category_id, GROUP_CONCAT(title, ', ') AS titles FROM books GROUP BY category_id",
		mysql: "SELECT category_id, GROUP_CONCAT(title SEPARATOR ', ') AS titles FROM books GROUP BY category_id",
		features: ['stringAgg']
	}}
/>

**Dialekt-Hinweis:** PostgreSQL und MySQL lehnen die erste Abfrage mit einem Fehler ab. SQLite nicht: Es
nimmt stillschweigend den Titel aus irgendeiner Zeile jeder Gruppe, und du erfährst nicht, aus welcher. Das
sieht aus, als würde es funktionieren, aber das Ergebnis ist willkürlich. Behandle es in jedem Dialekt als
Fehler. Texte zusammenzufassen heißt in jedem Dialekt anders, siehe das Panel oben.

**Zum Mitnehmen:** `GROUP BY` steckt Zeilen mit gleichen Werten in Gruppen, und die Abfrage liefert eine
Zeile pro Gruppe. NULL bildet eine eigene Gruppe. In SELECT darfst du nur die gruppierten Spalten und
Aggregate benutzen.
