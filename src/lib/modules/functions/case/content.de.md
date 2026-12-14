<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Manchmal hängt der Wert, den du willst, von einer Bedingung ab: Ein Buch ist „cheap“ unter einem Preis,
„normal“ unter einem anderen, sonst „expensive“. **CASE** ist das Wenn-Dann-Sonst von SQL. Es prüft
Bedingungen nacheinander und liefert den Wert der ersten, die TRUE ist.

<StepPlayer sql={examples.band} start="result" />

Sieh dir die Spalte **band** an. Für jede Zeile probiert SQL die `WHEN`-Bedingungen von oben nach unten und
hört bei der ersten TRUE auf. „The Silent Shore“ kostet 14.90: `price < 12` ist FALSE, `price < 20` ist
TRUE, also bekommt es 'normal', und die Prüfung endet. **ELSE** ist das, was du bekommst, wenn kein `WHEN`
TRUE ist. **END** schließt das CASE.

Die Reihenfolge zählt. Stünde `WHEN price < 20` zuerst, wäre jedes Buch unter 20 'normal', und die Zeile
`price < 12` würde nie erreicht.

## Die einfache Form

Vergleichst du nur eine Spalte mit festen Werten, schreibst du die Spalte einmal direkt hinter `CASE`:

<StepPlayer sql={examples.label} start="result" />

`CASE status WHEN 'shipped' THEN 'done' …` bedeutet dasselbe wie `WHEN status = 'shipped'`. Bestellungen mit
einem Status, der nicht aufgelistet ist, wie 'cancelled', bekommen den ELSE-Wert 'stopped'. Ohne ELSE
bekämen sie NULL.

## Die NULL-Falle

Sieh dir im ersten Beispiel „The Weather Book“ an. Es hat keinen Preis, steht aber als 'expensive' da.
Warum? `price < 12` ist NULL, nicht TRUE, und `price < 20` ist ebenfalls NULL. Ein WHEN zählt nur, wenn es
TRUE ist, beide werden also übersprungen, und die Zeile landet bei ELSE. Die Lösung: Behandle NULL zuerst,
mit einem eigenen WHEN.

<TryThis>

- Füge `WHEN price IS NULL THEN 'no price'` als erste Zeile im band-Beispiel ein. Was bekommt „The Weather Book“ jetzt?
- Tausche die ersten beiden WHEN-Zeilen. Was passiert mit den günstigen Büchern?
- Entferne die Zeile mit `ELSE`. Welche Zeilen werden NULL?
- Ergänze ein viertes Band: `WHEN price < 25 THEN 'pricey'` vor dem ELSE.

</TryThis>

Du kannst es auf der echten Datenbank ausführen:

<SqlPanel snippet={examples.band} />

## CASE in ORDER BY

CASE funktioniert überall, wo ein Wert stehen darf, auch in ORDER BY. Sortiere die Bücher alphabetisch,
aber setze die ausverkauften ans Ende:

<StepPlayer sql={examples.soldOutLast} start="orderBy" />

Sieh dir die sortierte Tabelle an: Das CASE gibt Büchern auf Lager eine 0 und Büchern mit `stock = 0` eine 1,
die ausverkauften kommen also zuletzt. Innerhalb jeder Gruppe entscheidet der Titel: „A Map of Tea“,
„The Weather Book“ und „Untitled Draft“ stehen in dieser Reihenfolge ganz unten.

**Dialekt-Hinweis:** CASE funktioniert in PostgreSQL, SQLite und MySQL gleich. Nur das Drumherum kann
abweichen, zum Beispiel wie NULL ohne CASE sortiert, oder `IIF()` und `IF()` als kürzere Varianten in SQLite
und MySQL. `CASE` selbst läuft überall, du kannst also dabei bleiben.

**Zum Mitnehmen:** `CASE WHEN … THEN … ELSE … END` liefert den Wert des ersten WHEN, das TRUE ist. Die
Reihenfolge zählt, eine Bedingung mit NULL ist nicht TRUE, und ohne ELSE bekommst du NULL.
