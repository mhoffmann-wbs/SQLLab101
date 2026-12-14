<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import ColumnPicker from './ColumnPicker.svelte';
	import examples from './examples.ts';
</script>

Eine Tabelle hat viele Spalten, aber meistens brauchst du nur ein paar davon. Hinter **SELECT** listest
du die gewünschten Spalten auf, getrennt durch Kommas, und **FROM** sagt, aus welcher Tabelle sie kommen.

<StepPlayer sql={examples.picked} start="select" />

Zuerst nimmt die Datenbank die ganze Tabelle (FROM), dann behält SELECT nur die Spalten, die du genannt
hast. Das Ergebnis hat genau diese Spalten, in der Reihenfolge, in der du sie geschrieben hast. Ein
einzelnes `*` ist die Kurzform für „alle Spalten, so wie sie in der Tabelle stehen“:

<StepPlayer sql={examples.all} start="select" />

Probier es jetzt selbst aus. Hake Spalten an und sieh zu, wie sich die Abfrage ändert. Die Reihenfolge,
in der du sie anhakst, ist die Reihenfolge in der SELECT-Liste:

<ColumnPicker />

Schreibst du die Spalten in anderer Reihenfolge, bekommst du dieselben Daten mit umsortierten Spalten.
Die Tabelle selbst ändert sich nie; SELECT legt nur fest, wie das Ergebnis aussieht:

<StepPlayer sql={examples.reordered} start="select" />

Führe die Abfrage auf der echten Datenbank aus:

<SqlPanel snippet={examples.picked} />

<TryThis>

- Klicke auf **Abfrage ändern** und ersetze `price` durch `prise`. Was sagt die Fehlermeldung? Welchen Namen bemängelt sie?
- Vertausche die beiden Spalten, sodass `price` zuerst kommt. Ändert sich dabei auch die Reihenfolge der Zeilen?
- Schreibe `SELECT *, price FROM books`. Ist `price` jetzt doppelt da?
- Schreibe `SELECT price, price FROM books`. Kannst du dieselbe Spalte zweimal auswählen?

</TryThis>

Mit `*` erkundest du eine Tabelle schnell. In echten Abfragen nennst du lieber die Spalten, die du
brauchst: Das Ergebnis bleibt klein und ändert sich nicht, wenn später jemand eine Spalte zur Tabelle
hinzufügt.

**Dialekt-Hinweis:** Die Fehlermeldung bei einer unbekannten Spalte ist in jedem Dialekt anders
formuliert. PostgreSQL sagt `column "prise" does not exist`, SQLite sagt `no such column: prise`.
Wechsle den Dialekt und führe die Abfrage mit dem Tippfehler aus, um beide zu vergleichen:

<SqlPanel snippet="SELECT title, prise FROM books" />

**Fazit:** SELECT legt die Spalten des Ergebnisses in der Reihenfolge fest, in der du sie schreibst. `*` steht für alle Spalten in Tabellenreihenfolge.
