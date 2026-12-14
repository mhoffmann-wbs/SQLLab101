<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const comma = 'SELECT COUNT(*) AS pairs FROM employees, categories';
	const noOn = 'SELECT COUNT(*) AS pairs FROM employees JOIN categories';
</script>

Manchmal zeigt der Fremdschlüssel in die eigene Tabelle. In `employees` enthält die Spalte `manager_id` die
`id` einer anderen Person im Team: der oder des Vorgesetzten. Um jede Person mit dem Namen ihrer
Vorgesetzten aufzulisten, verbindest du die Tabelle mit sich selbst. Der Trick: Du benutzt sie zweimal unter
zwei verschiedenen Aliasen, `e` für die Mitarbeiterin und `m` für den Vorgesetzten.

<StepPlayer sql={examples.managers} start="join" />

Im JOIN-Schritt erscheinen auf beiden Seiten dieselben sieben Zeilen. Zu jeder Person `e` sucht der Join
die Zeile `m`, deren `id` gleich `e.manager_id` ist. Aylin Demir hat `manager_id = 2`, also wird sie mit
Felix Wagner gepaart, der Zeile mit `id = 2`.

Die Aliase sind hier Pflicht. Ohne sie wäre `employees.name` mehrdeutig: der Name der Person oder der des
Vorgesetzten?

Clara Brandt, die Inhaberin, hat keine Vorgesetzte (`manager_id` ist NULL). Deshalb ist es ein LEFT JOIN:
Sie bleibt in der Liste, mit leerem Manager. Mit einem einfachen JOIN würde sie rausfallen, und du hättest
6 statt 7 Zeilen.

## CROSS JOIN: jede Zeile mit jeder

Ein **CROSS JOIN** hat keine ON-Bedingung. Jede Zeile der linken Tabelle wird mit jeder Zeile der rechten
Tabelle gepaart.

<StepPlayer sql={examples.everyPair} start="join" />

Es gibt 7 Mitarbeitende und 5 Kategorien, also hat der volle Join 7 × 5 = 35 Paare. Die WHERE-Klausel
behält dann nur die 2 Buchhändler, und 2 × 5 = 10 Zeilen bleiben übrig. Ein Cross Join ist nützlich, wenn
du wirklich alle Kombinationen willst: jede Person mit jeder Kategorie, jede Größe mit jeder Farbe, jeden
Tag mit jedem Laden.

Vorsicht bei der alten Kommaschreibweise. `FROM employees, categories` ist dasselbe wie ein CROSS JOIN.
Vergisst du die Bedingung in einer Abfrage, die ein echter Join sein sollte, explodiert das Ergebnis
unbemerkt zu allen Kombinationen. Bei größeren Tabellen sind das Millionen Zeilen.

<TryThis>

- Entferne `LEFT` aus der ersten Abfrage. Wessen Zeile verschwindet, und warum?
- Ergänze `m.role AS manager_role` im SELECT. Welche Rolle hat der Vorgesetzte von Julia Novak?
- Entferne das WHERE aus dem CROSS JOIN. Wie viele Zeilen kommen zurück?
- Wer im Team ist Vorgesetzter? Suche die Werte, die in `m.name` vorkommen.

</TryThis>

Die Kommaform liefert dieselben 35 Paare, ganz ohne `CROSS JOIN`:

<SqlPanel snippet={comma} />

**Dialekt-Hinweis:** CROSS JOIN und die Kommaschreibweise funktionieren in allen drei Dialekten. Anders ist
ein `JOIN` ohne `ON`: PostgreSQL weist ihn als Syntaxfehler zurück, SQLite und MySQL akzeptieren ihn und
behandeln ihn als CROSS JOIN. Ein vergessenes ON fällt also in zwei von drei Dialekten nicht auf. Probier
es aus (wechsle auf PostgreSQL oder SQLite).

<SqlPanel snippet={noOn} />

**Zum Mitnehmen:** Um einem Verweis innerhalb einer Tabelle zu folgen, verbinde die Tabelle mit sich selbst
unter zwei Aliasen und nimm `LEFT JOIN`, wenn manche Zeilen keinen Partner haben. `CROSS JOIN` paart jede
Zeile mit jeder: Zeilen links mal Zeilen rechts.
