<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Eine Tabelle enthält oft viel mehr Zeilen, als du brauchst. **WHERE** arbeitet wie ein Sieb: Die
Datenbank nimmt jede Zeile, prüft die Bedingung und behält die Zeile nur, wenn die Antwort **TRUE** ist.

<StepPlayer sql={examples.cheap} start="where" />

Sieh dir die Spalte **Bedingung** an: Jedes Buch bekommt TRUE oder FALSE. Ein Buch bekommt stattdessen
**NULL**. „The Weather Book“ hat noch keinen Preis, also kann die Datenbank nicht sagen, ob es weniger
als 15 kostet. WHERE behält nur TRUE, deshalb fliegt auch dieses Buch raus. Kapitel 4 erklärt NULL genauer.

Achte auch auf die Reihenfolge der Schritte. Du schreibst SELECT zuerst, aber die Datenbank filtert
zuerst die Zeilen und wählt erst danach die Spalten aus.

<TryThis>

- Klicke auf **Abfrage ändern** und ersetze `15` durch `20`. Wie viele Bücher bleiben jetzt?
- Probiere `>=` statt `<`. Ist „The Weather Book“ wieder dabei? Warum nicht?
- Finde die ausverkauften Bücher: `WHERE stock = 0`.
- Schreibe `<>` (ungleich) statt `<`. Bekommst du genau die Zeilen, die vorher rausgeflogen sind?

</TryThis>

Die Vergleichsoperatoren sind `=`, `<>` (ungleich; `!=` geht auch), `<`, `<=`, `>` und `>=`.
Textwerte stehen in **einfachen Anführungszeichen**. Hier ist ein WHERE auf Text, das du auf der echten
Datenbank ausführen kannst:

<SqlPanel snippet={examples.berlin} />

**Dialekt-Hinweis:** In PostgreSQL und SQLite passt `'berlin'` nicht zu `'Berlin'`. MySQL ignoriert
Groß- und Kleinschreibung standardmäßig, dort passt es. Wechsle oben den Dialekt und vergleiche.

<SqlPanel
snippet={{
		sql: "SELECT name, city FROM customers WHERE city = 'berlin'",
		features: ['textEquality']
	}}
/>

**Fazit:** WHERE prüft eine Bedingung für jede Zeile und behält nur die Zeilen, bei denen sie TRUE ist.
FALSE und NULL werden beide herausgefiltert.
