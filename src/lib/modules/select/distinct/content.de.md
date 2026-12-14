<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';
</script>

Manche Spalten wiederholen ihre Werte immer wieder. Zehn Kunden wohnen in nur vier Ländern. Fragst du
nach dem Land jedes Kunden, bekommst du zehn Zeilen. **DISTINCT** hinter SELECT entfernt die Wiederholungen,
sodass jede verschiedene Ergebniszeile genau einmal übrig bleibt.

<StepPlayer sql={examples.countries} start="distinct" />

Die Reihenfolge der Schritte ist wichtig: Die Datenbank wählt zuerst die Spalten aus (SELECT) und
entfernt erst danach Zeilen, die dadurch identisch geworden sind (DISTINCT). Kunden mit demselben Land
sehen gleich aus, sobald alle anderen Spalten weg sind.

DISTINCT gilt für die **ganze Zeile** des Ergebnisses, nicht für eine einzelne Spalte. Bei zwei Spalten
ist eine Zeile nur dann ein Duplikat, wenn beide Werte mit einer anderen Zeile übereinstimmen:

<StepPlayer sql={examples.pairs} start="distinct" />

Das Paar `Germany, Berlin` erscheint nur einmal, obwohl zwei Kunden in Berlin wohnen. Außerdem gibt es
zwei Kunden ohne Stadt (NULL). Sie bleiben hier zwei Zeilen, weil einer in Germany und der andere in France
wohnt: Ihre Paare sind verschieden.

Und NULL? Normalerweise sind zwei NULL-Werte nie gleich, aber DISTINCT behandelt sie als denselben Wert:

<StepPlayer sql={examples.cities} start="distinct" />

Zwei Kunden haben keine Stadt, trotzdem taucht NULL im Ergebnis nur einmal auf. Führe es auf der echten
Datenbank aus:

<SqlPanel snippet={examples.cities} />

<TryThis>

- Klicke auf **Abfrage ändern** und entferne `DISTINCT`. Wie viele Zeilen bekommst du jetzt? Und mit DISTINCT?
- Nimm `SELECT DISTINCT country, city FROM customers`. Warum bekommst du 8 Zeilen, obwohl es nur 4 Länder gibt?
- Probiere `SELECT DISTINCT country, city, name FROM customers`. Warum entfernt DISTINCT jetzt nichts mehr?
- Bleibt die Reihenfolge der Zeilen zwischen PostgreSQL und SQLite gleich? Wechsle den Dialekt und vergleiche.

</TryThis>

**Dialekt-Hinweis:** DISTINCT verspricht keine Reihenfolge. Ohne ORDER BY können die Zeilen in jedem
Dialekt in anderer Reihenfolge kommen, obwohl es dieselben Zeilen sind. Wie du sortierst, zeigt Kapitel 3.

**Fazit:** DISTINCT behält jede verschiedene Ergebniszeile einmal. Es vergleicht ganze Zeilen und behandelt NULL-Werte als gleich.
