<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

`email = NULL` findet nichts, weil ein Vergleich mit einem unbekannten Wert unbekannt ist. Um zu fragen,
ob ein Wert fehlt, hat SQL einen eigenen Test: **IS NULL**. Er antwortet nie mit NULL, nur mit TRUE oder
FALSE.

<StepPlayer sql={examples.noEmail} start="where" />

Jetzt steht in der Spalte **Bedingung** bei Sofia Rossi TRUE und bei allen anderen FALSE. Keine Zeile
bekommt NULL, also fällt nichts durchs Raster.

**IS NOT NULL** ist das Gegenteil: Es behält die Zeilen, die einen Wert haben.

<StepPlayer sql={examples.hasCity} start="where" />

## Die unbekannten Zeilen zurückholen

Im vorigen Modul hat `city <> 'Berlin'` die beiden Kunden ohne Stadt verloren. Wenn sie in die Liste
gehören, sag es mit OR:

<StepPlayer sql={examples.orUnknown} start="where" />

Bei Lucas Martin ist der erste Teil NULL und der zweite TRUE. NULL OR TRUE ist TRUE, also bleibt er.
Jetzt hat die Liste 8 Zeilen: alle außer den beiden, die in Berlin wohnen.

## Die Falle NOT IN

`NOT IN` ist die Kurzform für mehrere `<>`, verbunden mit AND. Deshalb ist ein NULL in der Liste
gefährlich:

<StepPlayer sql={examples.notIn} start="where" />

Jede Zeile fliegt raus. Bei London ist `city <> 'Berlin'` TRUE, aber `city <> NULL` ist NULL, und
TRUE AND NULL ist NULL. Keine Zeile kann je durchkommen. Selbst tippst du selten NULL in eine Liste, aber
die Liste kann aus einer Abfrage kommen (Kapitel 8), und dann leert ein einziger fehlender Wert dein
Ergebnis.

<TryThis>

- Ändere das erste Beispiel zu `WHERE email IS NOT NULL`. Wie viele Kunden haben eine E-Mail?
- Finde die Bücher ohne Kategorie: `SELECT title FROM books WHERE category_id IS NULL`.
- Wer im Team hat keine Vorgesetzte und keinen Vorgesetzten? Sieh dir in der Tabelle `employees` die Spalte `manager_id` an.
- Entferne im NOT-IN-Beispiel `, NULL` aus der Liste. Welche Zeilen kommen zurück, und welche fehlen immer noch?

</TryThis>

Du kannst die OR-Version auf der echten Datenbank ausführen:

<SqlPanel snippet={examples.orUnknown} />

**Dialekt-Hinweis:** PostgreSQL und SQLite haben eine kürzere Schreibweise für „verschieden, und NULL
zählt als normaler Wert“: `IS DISTINCT FROM`. Sie liefert nie NULL. MySQL schreibt `<=>` für „gleich,
NULL eingeschlossen“ und setzt für „verschieden“ ein NOT davor. Wechsle den Dialekt, um die MySQL-Form
zu sehen.

<SqlPanel
snippet={{
		sql: "SELECT name, city FROM customers WHERE city IS DISTINCT FROM 'Berlin'",
		mysql: "SELECT name, city FROM customers WHERE NOT (city <=> 'Berlin')",
		features: ['nullSafeEqual']
	}}
/>

**Zum Mitnehmen:** Teste fehlende Werte mit `IS NULL` und `IS NOT NULL`, nie mit `= NULL`. Wenn Zeilen mit
NULL in dein Ergebnis gehören, ergänze `OR column IS NULL`. Und halte NULL aus `NOT IN`-Listen heraus.
