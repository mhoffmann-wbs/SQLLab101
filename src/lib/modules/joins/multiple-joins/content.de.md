<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const lastTitle = 'SELECT o.id, b.title FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN books b ON b.id = oi.book_id WHERE o.customer_id = 3 ORDER BY o.id, b.title';
</script>

Ein Join verbindet zwei Tabellen. Für mehr schreibst du einfach weitere Joins hintereinander. Die Frage
„Welche Bücher hat Kunde 1 bestellt?“ geht durch drei Tabellen, denn eine Bestellung enthält keine Titel.
Sie verweist nur auf Zeilen in `order_items`, und diese verweisen auf `books`:

`orders` → `order_items` → `books`

<StepPlayer sql={examples.orderLines} start="join" />

Geh die zwei JOIN-Schritte durch. Zuerst hängt `orders o JOIN order_items oi` die Posten an jede
Bestellung. Das Ergebnis dieses Joins wird dann zur linken Seite des zweiten, `JOIN books b`, der die
Buchdetails ergänzt. Jeder JOIN ist ein Schritt, und jede ON-Bedingung folgt einem Fremdschlüssel:
`oi.order_id = o.id`, danach `b.id = oi.book_id`.

WHERE läuft nach allen Joins. Kunde 1 (Emma Schulz) hat 3 Bestellungen mit 6 Posten, also bleiben 6
Zeilen. Eine Bestellung mit mehreren Büchern erscheint einmal pro Buch.

Beachte: `customer_id` steckt in `orders`, du kannst also filtern, ohne `customers` zu verbinden.
Verbinde eine Tabelle nur, wenn du ihre Spalten brauchst.

## Joins plus GROUP BY

Verbundene Zeilen lassen sich wie alle anderen gruppieren. Wie viel hat jeder Kunde ausgegeben? Der Umsatz
ist `quantity * unit_price` jedes Postens, summiert pro Kunde:

<StepPlayer sql={examples.revenue} start="join" />

Kunden, die nie bestellt haben, Oliver Smith und Jonas Weber, fehlen: Beide Joins sind INNER JOINs.
Hannah Klein gibt mit 128.20 am meisten aus. Willst du alle in der Liste, mit 0 bei den Kunden ohne
Bestellung, müssen beide Joins zu LEFT JOINs werden (nur mit dem ersten würde der zweite Inner Join sie wieder rauswerfen), und die Summe braucht dann `COALESCE`.

<TryThis>

- Ändere `o.customer_id = 1` auf `3`. Welche Bestellung wurde storniert, und was war darin?
- Ergänze `o.status` im SELECT der ersten Abfrage. Was siehst du?
- Ergänze `ORDER BY o.id, b.title` in der ersten Abfrage, damit die Zeilen immer in derselben Reihenfolge kommen.
- Ändere in der Umsatz-Abfrage beide `JOIN`s zu `LEFT JOIN`. Wer erscheint, und wie hoch ist `spent`?

</TryThis>

Die Abfrage für einen anderen Kunden kannst du selbst ausführen:

<SqlPanel snippet={lastTitle} />

**Dialekt-Hinweis:** Joins funktionieren in allen Dialekten gleich, aber Geldbeträge sehen nicht gleich aus.
`SUM` über Dezimalpreise liefert in PostgreSQL `128.20`, eine exakte Dezimalzahl. SQLite speichert solche
Zahlen als binäre Fließkommazahl und zeigt daher `128.2` und `51` statt `51.00`. In anderen Summen kann
es winzige Rundungsfehler zeigen. Setze die Summe in `ROUND(…, 2)`, wenn die Anzeige überall gleich sein
soll.

**Zum Mitnehmen:** Verkette Joins, um Fremdschlüsseln über mehrere Tabellen zu folgen: Jedes `JOIN … ON`
fügt eine Tabelle hinzu. Die Bedingungen folgen den Schlüsseln, WHERE filtert die verbundenen Zeilen, und
GROUP BY kann sie danach zusammenfassen.
