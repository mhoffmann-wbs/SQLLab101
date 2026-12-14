<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

NULL bringt nicht nur WHERE durcheinander. Es breitet sich auch in Berechnungen aus: Alles, was du aus
einem unbekannten Wert berechnest, ist ebenfalls unbekannt. Wie viel ist der Bestand jedes Buchs wert?

<StepPlayer sql={examples.spread} start="result" />

Sieh dir „The Weather Book“ in der neuen Spalte **stock_value** an. Sein Bestand ist 0, und 0 mal
irgendwas ist 0, trotzdem ist das Ergebnis NULL. SQL denkt nicht über die Zahlen nach: Ein NULL in einer
Berechnung macht das ganze Ergebnis zu NULL. Dasselbe passiert bei `+`, `-`, `/` und beim Verbinden von
Texten mit `||`.

## COALESCE: der erste Wert, der nicht NULL ist

**COALESCE** bekommt eine Liste von Werten und liefert den ersten, der nicht NULL ist. Mit einem festen
Wert am Ende füllt es die Lücken:

<StepPlayer sql={examples.label} start="result" />

Lucas Martin und Jonas Weber bekommen jetzt „unknown“ in der Spalte **place**. Alle anderen behalten ihre
Stadt, weil ihre Stadt der erste Wert ist, der nicht NULL ist.

Die Liste darf länger als zwei sein, und die Werte dürfen Spalten sein. Fehlt die Stadt, nimm das Land:

<StepPlayer sql={examples.fallback} start="result" />

COALESCE ändert die Tabelle nicht. Es entscheidet nur, was dein Ergebnis zeigt. Der Ersatzwert sollte
denselben Typ haben wie die Spalte: einen Text für eine Textspalte, eine Zahl für eine Zahlenspalte.

<TryThis>

- Schreibe im Bestands-Beispiel `COALESCE(price, 0) * stock`. Was bekommt „The Weather Book“ jetzt?
- Ändere im zweiten Beispiel `'unknown'` in `'-'`.
- Ergänze einen dritten Wert: `COALESCE(city, country, 'nowhere')`. Wird er je benutzt? Warum nicht?
- Zeig jedes Buch mit seiner `category_id` und `0`, wo die Kategorie fehlt.

</TryThis>

Du kannst es auf der echten Datenbank ausführen:

<SqlPanel snippet={examples.label} />

## Texte mit NULL verbinden

`||` verhält sich wie Rechnen: Ein Teil, der NULL ist, macht den ganzen Text zu NULL. `CONCAT()` ist
anders, und hier sind sich die Dialekte uneinig. In PostgreSQL und SQLite überspringt CONCAT Teile, die
NULL sind. In MySQL liefert CONCAT NULL, sobald ein Teil NULL ist, dort brauchst du also auch COALESCE.

<SqlPanel
snippet={{
		sql: "SELECT name, name || ' from ' || city AS with_bars, CONCAT(name, ' from ', city) AS with_concat FROM customers",
		mysql: "SELECT name, CONCAT(name, ' from ', city) AS with_concat FROM customers",
		mysqlEquivalent: "SELECT name, name || ' from ' || city AS with_concat FROM customers",
		features: ['concat', 'concatNull']
	}}
/>

**Dialekt-Hinweis:** COALESCE funktioniert in allen drei Dialekten. SQLite und MySQL kennen außerdem
`IFNULL(a, b)`, also COALESCE mit genau zwei Werten. PostgreSQL kennt IFNULL nicht, deshalb ist COALESCE
die Funktion, die du dir merken solltest.

**Zum Mitnehmen:** Eine Berechnung mit NULL ergibt NULL. `COALESCE(a, b, …)` liefert den ersten Wert,
der nicht NULL ist, so setzt du einen Ersatzwert an die Stelle der Lücken.
