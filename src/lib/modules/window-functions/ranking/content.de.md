<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const topNull = 'WITH ranked AS (SELECT title, category_id, price, RANK() OVER (PARTITION BY category_id ORDER BY price DESC) AS r FROM books WHERE price IS NOT NULL) SELECT title, category_id, price FROM ranked WHERE r = 1';
	const ntile = 'SELECT name, salary, NTILE(3) OVER (ORDER BY salary DESC) AS band FROM employees';
	const groups = 'SELECT category_id, COUNT(*) AS n, RANK() OVER (ORDER BY COUNT(*) DESC) AS r FROM books GROUP BY category_id';
	const nulls = {
		sql: 'SELECT title, price, RANK() OVER (ORDER BY price DESC) AS r FROM books',
		features: ['nullOrder']
	};
</script>

Welches Buch ist das neueste? Und das zweitneueste? Um Zeilen in eine Rangfolge zu bringen, brauchst du zwei
Dinge: eine Reihenfolge und eine Möglichkeit, die Zeilen darin zu nummerieren. Die Reihenfolge steht in der
`OVER`-Klausel: `OVER (ORDER BY published_year DESC)` heißt „zähle in dieser Reihenfolge“. Drei Funktionen
zählen, und sie unterscheiden sich nur darin, wie sie mit **Gleichständen** umgehen.

<StepPlayer sql={examples.newest} start="window" />

Sieh dir den OVER-Schritt an. Die Bücher sind nach Jahr sortiert, das neueste zuerst. „The Weather Book“
(2025) steht allein ganz oben und bekommt von allen drei Funktionen die 1. Danach teilen sich zwei Bücher das
Jahr 2024:

- `ROW_NUMBER()` wiederholt nie eine Nummer: 2 und 3. Bei einem Gleichstand wäre willkürlich, welche Zeile
  die kleinere Nummer bekommt, deshalb hängt das Beispiel `id` als Tie-Breaker an.
- `RANK()` gibt gleichen Zeilen dieselbe Nummer und springt danach weiter: 2 und 2, die nächste Nummer ist 4.
  Die beiden Bücher von 2023 bekommen beide 4, und das nächste, von 2022, bekommt 6.
- `DENSE_RANK()` gibt gleichen Zeilen ebenfalls dieselbe Nummer, springt aber nicht: 2 und 2, dann 3 für 2023
  und 4 für 2022.

Für die sechs neuesten Bücher ergibt das ROW_NUMBER 1, 2, 3, 4, 5, 6, RANK 1, 2, 2, 4, 4, 6 und DENSE_RANK
1, 2, 2, 3, 3, 4.

## Die Besten pro Gruppe

Mit `PARTITION BY` beginnt das Zählen in jeder Partition von vorn. Das ist das klassische Rezept für „das
beste Buch jeder Kategorie“: innerhalb der Kategorien ranken, dann Rang 1 behalten. Wie im letzten Modul
gesehen, kannst du nicht direkt nach einer Fensterfunktion filtern, das Ranking kommt also in eine CTE.

<SqlPanel snippet={topNull} />

Fünf Zeilen: „Quiet Engines“ für Fiction (18.00), „Cells and Circuits“ für Science (29.90), „The Glass
Archive“ für History (21.00), „Bread and Time“ für Cooking (24.00) und „Untitled Draft“, das Buch ohne
Kategorie, als Spitze seiner eigenen Partition. Die Abfrage ignoriert Bücher ohne Preis
(`WHERE price IS NOT NULL`). Warum das wichtig ist, steht im Dialekt-Hinweis unten.

## NTILE: gleich große Eimer

`NTILE(n)` vergibt keinen Rang, sondern schneidet die sortierten Zeilen in n etwa gleich große Eimer.

<SqlPanel snippet={ntile} />

Sieben Mitarbeiter in 3 Eimern: Größen 3, 2 und 2. Die übrige Zeile landet im ersten Eimer. Band 1 sind die
drei Bestverdienenden: Clara Brandt, Felix Wagner und Julia Novak.

## Gruppen ranken

Fensterfunktionen laufen nach GROUP BY, sie können also die Gruppen selbst ranken:

<SqlPanel snippet={groups} />

Die Kategorien werden nach ihrer Bücherzahl gerankt: Fiction ist mit 5 Büchern auf Platz 1, Science mit 4 auf
Platz 2. History und Cooking haben beide 3 Bücher und teilen sich Rang 3, die Gruppe ohne Kategorie mit einem
Buch ist deshalb Platz 5: RANK springt, wie oben.

<TryThis>

- Zeige die drei neuesten Bücher jeder Kategorie: `ROW_NUMBER()` mit `PARTITION BY`, eine CTE und `WHERE n &lt;= 3`.
- Ranke die Kunden nach der Anzahl ihrer Bestellungen.
- Ändere in der Abfrage für das Beste pro Kategorie `RANK` zu `DENSE_RANK`. Ändert sich etwas? Warum oder warum nicht?
- Ranke die Mitarbeiter nach Gehalt innerhalb ihrer `role`.

</TryThis>

**Dialekt-Hinweis:** Die Ranking-Funktionen sind in allen drei Dialekten gleich, das Sortieren von NULL aber
nicht. Führe das in jedem Dialekt aus:

<SqlPanel snippet={nulls} />

PostgreSQL behandelt NULL als größer als jeden Wert, in einem absteigenden Ranking ist „The Weather Book“,
das Buch ohne Preis, also Rang 1. SQLite und MySQL setzen es ans Ende, auf Rang 16. Das ändert auch das
beste Buch der Kategorie 2, wenn du in der Abfrage oben `WHERE price IS NOT NULL` weglässt: In PostgreSQL
wäre es „The Weather Book“. Für dasselbe Ergebnis überall filterst du die NULLs vorher heraus oder schreibst
`ORDER BY price DESC NULLS LAST` in OVER (PostgreSQL und SQLite; MySQL kennt kein `NULLS LAST`, setzt NULL
aber bei absteigender Sortierung ohnehin ans Ende).

**Zum Mitnehmen:** `ORDER BY` in `OVER` legt die Zählreihenfolge fest. `ROW_NUMBER` nummeriert jede Zeile
anders, `RANK` gibt Gleichständen dieselbe Nummer und springt weiter (1, 2, 2, 4), `DENSE_RANK` springt
nicht (1, 2, 2, 3). Mit `PARTITION BY` beginnt das Ranking pro Gruppe neu, und eine CTE mit `WHERE r = 1`
liefert die Spitzenzeile jeder Gruppe.
