<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import TruthTable from './TruthTable.svelte';
</script>

Eine Bedingung reicht oft nicht. Du willst Bücher, die günstig **und** auf Lager sind, oder Kundinnen und
Kunden aus Berlin **oder** London. Drei Wörter kombinieren Bedingungen: **AND**, **OR** und **NOT**.

**AND** behält eine Zeile nur, wenn beide Bedingungen TRUE sind:

<StepPlayer sql={examples.both} start="where" />

Sieh dir die Spalte **Bedingung** an. Ein Buch braucht ein TRUE für den Preis und ein TRUE für den
Bestand. Ein einziges FALSE reicht, damit es rausfliegt.

**OR** behält eine Zeile, wenn mindestens eine Bedingung TRUE ist:

<StepPlayer sql={examples.either} start="where" />

Jetzt genügt ein TRUE. „The Weather Book“ hat keinen Preis, also ist `price > 25` dort NULL, aber
`stock = 0` ist TRUE, und TRUE OR NULL ergibt TRUE. Das Buch bleibt. NULL bekommt ein eigenes Kapitel.

**NOT** dreht eine Bedingung um: Aus TRUE wird FALSE und aus FALSE wird TRUE.

<StepPlayer sql={examples.not} start="where" />

Probiere alle Kombinationen selbst aus:

<TruthTable />

## AND bindet stärker als OR

Wenn du AND und OR mischst, wertet SQL zuerst AND aus, so wie Punkt- vor Strichrechnung gilt. Diese Abfrage
klingt nach „Buchhändler oder Lagerpersonal, die mehr als 3000 verdienen“:

<StepPlayer sql={examples.noParens} start="where" />

Die Datenbank liest sie aber als `role = 'Bookseller'` **OR** (`role = 'Warehouse'` AND `salary > 3000`).
Jede Buchhändlerin und jeder Buchhändler kommt durch, egal bei welchem Gehalt. Mit Klammern änderst du die
Gruppierung:

<StepPlayer sql={examples.parens} start="where" />

Jetzt gilt der Gehaltstest für beide Rollen, und es bleibt nur eine Person übrig. Setze immer Klammern, wenn
du AND und OR in einem WHERE mischst, auch wenn sie nicht unbedingt nötig sind. So ist deine Absicht klar.

<TryThis>

- Ersetze im OR-Beispiel `OR` durch `AND`. Wie viele Bücher bleiben übrig, und warum?
- Kombiniere drei Bedingungen: `WHERE price < 15 AND stock > 5 AND published_year >= 2018`.
- Entferne im Klammer-Beispiel die Klammern wieder. Welche Person kommt zurück?
- Schreibe `WHERE NOT (price < 15 AND stock > 5)` auf die Tabelle books. Bekommst du das Gegenteil des AND-Beispiels?

</TryThis>

Eine Abfrage mit Klammern kannst du auf der echten Datenbank ausführen:

<SqlPanel snippet={examples.parens} />

**Fazit:** AND braucht beide Bedingungen, OR genügt eine, NOT dreht die Antwort um. AND wird vor OR
ausgewertet, also setze Klammern um alles, was zusammengehören soll.
