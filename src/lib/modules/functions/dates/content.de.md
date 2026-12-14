<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Datumswerte werden als `JJJJ-MM-TT` geschrieben, Jahr zuerst, etwa `2024-01-05`. Diese Reihenfolge hat einen
schönen Nebeneffekt: Datumswerte lassen sich auch als einfacher Text richtig vergleichen und sortieren.
Alles ab Juni:

<SqlPanel
snippet={"SELECT id, ordered_on FROM orders WHERE ordered_on >= '2024-06-01' ORDER BY ordered_on"}
/>

**In diesem Modul kommt es am meisten auf den Dialekt an.** PostgreSQL, SQLite und MySQL behandeln
Datumswerte jeweils auf ihre Art. Stell den Dialekt im Header um und sieh, wie sich das SQL in den
Beispielen unten ändert. Die Idee ist überall dieselbe, nur die Wörter unterscheiden sich.

## Ein Datum zerlegen

In welchem Monat wurde jede Bestellung aufgegeben?

<StepPlayer sql={examples.month} start="result" />

Sieh dir die Spalte **month** an. PostgreSQL hat `EXTRACT(MONTH FROM ordered_on)`, MySQL hat
`MONTH(ordered_on)`, und SQLite nutzt `strftime('%m', ordered_on)`. Das liefert Text, deshalb macht das
Beispiel mit CAST eine Zahl daraus. Genauso geht es mit `YEAR` und `DAY`.

## Tage addieren

Wann ist jede Bestellung fällig, 7 Tage nach dem Bestelldatum?

<StepPlayer sql={examples.due} start="result" />

In PostgreSQL ist `ordered_on + 7` einfach das Datum 7 Tage später. SQLite braucht
`date(ordered_on, '+7 days')`, und MySQL nutzt `DATE_ADD(ordered_on, INTERVAL 7 DAY)`.

Jetzt die Falle. SQLite beschwert sich nicht, wenn du die PostgreSQL-Variante schreibst. Es liefert
etwas, und das ist falsch. Wechsle zu SQLite und führe es aus:

<SqlPanel
snippet={{
		sql: 'SELECT id, ordered_on, ordered_on + 7 FROM orders',
		mysql: 'SELECT id, ordered_on, DATE_ADD(ordered_on, INTERVAL 7 DAY) FROM orders',
		features: ['addDays']
	}}
/>

In SQLite steht in jeder Zeile 2031. SQLite hat keinen Datumstyp: Es liest den Text '2024-01-05' als die
Zahl 2024 und addiert 7. Eine falsche Antwort ohne Fehlermeldung ist die schlimmste Sorte, prüfe also bei
einer Datumsrechnung nach einem Dialektwechsel die ersten Zeilen.

## Tage zwischen zwei Daten

Wie viele Tage gehörte jede Kundin und jeder Kunde bis zum 1. Januar 2025 zum Laden?

<StepPlayer sql={examples.days} start="result" />

In PostgreSQL ist ein Datum minus ein anderes die Anzahl der Tage. MySQL hat `DATEDIFF(später, früher)`.
SQLite macht aus beiden Daten mit `julianday()` Tageszahlen und zieht sie ab; das Beispiel wandelt das
Ergebnis in eine ganze Zahl um. Jonas Weber ist am 2024-12-01 beigetreten, er kommt auf 31 Tage.

<TryThis>

- Ändere im Fälligkeits-Beispiel `7` in `30`.
- Zeig das Jahr statt des Monats: `EXTRACT(YEAR FROM ordered_on)`, `YEAR(…)` oder `strftime('%Y', …)`.
- Stell den Dialekt um und vergleiche das SQL aller drei Beispiele. Was bleibt gleich?
- Zeig nur die Bestellungen eines Monats, indem du die Monatsberechnung in `WHERE` benutzt.

</TryThis>

Du kannst es auf der echten Datenbank ausführen:

<SqlPanel snippet={examples.due} />

Das heutige Datum hat eine eigene Funktion. Das Ergebnis ändert sich jeden Tag, deshalb nutzen wir es nicht
in den Beispielen:

<SqlPanel
snippet={{
		sql: 'SELECT CURRENT_DATE AS today',
		sqlite: "SELECT date('now') AS today",
		mysql: 'SELECT CURDATE() AS today',
		features: ['currentDate']
	}}
/>

**Dialekt-Hinweis:** `CURRENT_DATE` funktioniert in allen drei Dialekten (MySQL kennt auch `CURDATE()`,
SQLite auch `date('now')`). SQLite liefert es als Text, weil es keinen Datumstyp hat. Zerlegen, Tage addieren und Tage zählen unterscheiden sich in allen drei
Dialekten, wie oben gezeigt. Wenn du eine Abfrage in einen anderen Dialekt mitnimmst, sind Datumswerte die
erste Stelle, die du prüfen solltest.

**Zum Mitnehmen:** Datumswerte im Format `JJJJ-MM-TT` sortieren und vergleichen sich richtig. Einen Teil
herausnehmen, Tage addieren und Tage zählen haben je Dialekt ihre eigene Schreibweise, und in SQLite kann
eine falsche Schreibweise ein falsches Ergebnis ohne Fehler liefern.
