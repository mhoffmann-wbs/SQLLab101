<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const days = {
		sql: 'SELECT customer_id, id, ordered_on, ordered_on - LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS days FROM orders',
		sqlite: 'SELECT customer_id, id, ordered_on, CAST(julianday(ordered_on) - julianday(LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on)) AS INTEGER) AS days FROM orders',
		mysql: 'SELECT customer_id, id, ordered_on, DATEDIFF(ordered_on, LAG(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on)) AS days FROM orders',
		features: ['dateDiff']
	};
	const offset = 'SELECT id, ordered_on, LAG(id, 1, 0) OVER (ORDER BY id) AS prev_id, LEAD(id, 2, 0) OVER (ORDER BY id) AS two_later FROM orders';
	const first = 'SELECT customer_id, id, ordered_on, FIRST_VALUE(ordered_on) OVER (PARTITION BY customer_id ORDER BY ordered_on) AS first_order FROM orders';
	const change = 'SELECT name, hired_on, salary, salary - LAG(salary) OVER (ORDER BY hired_on) AS diff FROM employees';
</script>

Manchmal muss eine Zeile etwas über ihre Nachbarin wissen. Wann hat dieser Kunde das Mal davor bestellt? Ist
das Gehalt gestiegen oder gesunken im Vergleich zur Person, die kurz vorher eingestellt wurde? Mit dem
bisherigen Werkzeug bräuchtest du einen Self Join. **LAG** und **LEAD** sind kürzer: `LAG(x)` liefert `x`
aus der **vorigen** Zeile des Fensters, `LEAD(x)` aus der **nächsten**. „Vorige“ bedeutet: in der
Reihenfolge des ORDER BY im Fenster.

<StepPlayer sql={examples.previous} start="window" />

Im OVER-Schritt sind die Bestellungen nach Kunde gruppiert und nach Datum sortiert. Jede Zeile hat jetzt in
der Spalte `previous` das Datum der Bestellung davor. `PARTITION BY customer_id` ist hier wichtig: „Vorige“
bleibt beim selben Kunden, das Fenster greift nie zu einem anderen hinüber. Die erste Bestellung jedes Kunden
hat nichts vor sich, `previous` ist dort NULL. Es gibt 8 NULLs, eins für jeden der 8 Kunden, die überhaupt
bestellt haben (Oliver Smith und Jonas Weber haben keine Bestellung).

## Tage zwischen Bestellungen

Ziehst du das vorige Datum vom aktuellen ab, bekommst du den Abstand. Wie man Datumswerte abzieht, hängt vom
Dialekt ab, dieses Panel ändert sich also mit dem Schalter im Kopf der Seite:

<SqlPanel snippet={days} />

Die erste Bestellung jedes Kunden liefert weiterhin NULL: NULL minus irgendetwas ist NULL. Der größte
Abstand beträgt 192 Tage, bei Kunde 3 zwischen den Bestellungen 4 und 16.

## Anderer Abstand, anderer Standardwert

`LAG(x, n, default)` hat zwei optionale Zusatzargumente: `n` sagt, wie viele Zeilen zurückgeschaut wird
(Standard ist 1), und `default` ist der Wert, der statt NULL zurückkommt, wenn es diese Zeile nicht gibt.

<SqlPanel snippet={offset} />

Bei der ersten Bestellung findet `LAG` nichts und liefert die 0, die du übergeben hast. `LEAD(id, 2, 0)`
schaut zwei Zeilen voraus, deshalb bekommen die letzten beiden Bestellungen 0.

## FIRST_VALUE: der Anfang des Fensters

`FIRST_VALUE(x)` liefert `x` aus der ersten Zeile des Fensters. Zusammen mit `PARTITION BY` bekommt jede
Zeile das Datum der ersten Bestellung ihres Kunden:

<SqlPanel snippet={first} />

Bestellung 11 gehört zu Kunde 1, dessen erste Bestellung am 2024-01-05 war, also zeigt die Zeile dieses
Datum. Das Gegenstück `LAST_VALUE` braucht einen ausdrücklichen Frame, wie das vorige Modul gezeigt hat.

## Änderung von einer Zeile zur nächsten

Der typische Einsatz von LAG ist der **Unterschied** zwischen Nachbarn: Preisänderungen, Wachstum pro Monat,
Schritte in einer Reihe. Hier ist es das Gehalt im Vergleich zur Person, die kurz vorher eingestellt wurde:

<SqlPanel snippet={change} />

Clara Brandt, die Erste, hat NULL. Felix Wagner verdient 1900 weniger als Clara, und Julia Novak ist die
Einzige, die mehr verdient als die Person vor ihr (+500).

<TryThis>

- Zeige jede Bestellung mit dem Datum der **nächsten** Bestellung des Kunden, mit `LEAD`.
- Zeige den Abstand in Tagen zur nächsten statt zur vorigen Bestellung. Welche Bestellungen haben keine nächste?
- Liste die `books` nach `price` sortiert auf, jedes mit dem Titel des nächstteureren Buchs.
- Entferne im ersten Beispiel `PARTITION BY customer_id`. Was bedeutet `previous` jetzt?

</TryThis>

**Dialekt-Hinweis:** `LAG`, `LEAD` und `FIRST_VALUE` sind in PostgreSQL, SQLite (ab 3.25) und MySQL (ab 8.0)
gleich. Die Datumsrechnung drumherum ist es nicht. PostgreSQL zieht Datumswerte direkt ab, SQLite braucht
`julianday()` (ein einfaches `-` würde nur die führenden Zahlen des Textes abziehen und 0 ergeben), und MySQL
nimmt `DATEDIFF()`. Das Panel oben zeigt jede Variante, wenn du den Dialekt umschaltest.

**Zum Mitnehmen:** `LAG(x)` liest `x` aus der vorigen Zeile und `LEAD(x)` aus der nächsten, in der
Reihenfolge des Fensters und mit `PARTITION BY` innerhalb jeder Gruppe. Die erste oder letzte Zeile
bekommt NULL oder den Wert, den du als drittes Argument angibst. `FIRST_VALUE(x)` liest aus der ersten Zeile,
und die Differenz zur Nachbarin ergibt die Änderung von Zeile zu Zeile.
