<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const notExists = 'SELECT c.name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)';
	const noReports = 'SELECT e.name FROM employees e WHERE NOT EXISTS (SELECT 1 FROM employees x WHERE x.manager_id = e.id)';
	const inSelect = 'SELECT c.name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders FROM customers c';
</script>

Welche Bücher sind teurer als der Durchschnitt **ihrer eigenen Kategorie**? Der Durchschnitt ist für jede
Kategorie ein anderer, deshalb reicht eine Unterabfrage mit einer festen Antwort nicht. Sie muss wissen,
für welches Buch sie gerade arbeitet. Das kann sie: Innerhalb der Unterabfrage darfst du Spalten der
äußeren Abfrage verwenden. Eine solche Unterabfrage heißt **korreliert**.

<StepPlayer sql={examples.aboveCategory} start="where" />

Sieh dir den WHERE-Schritt an. Die zusätzliche Spalte **Unterabfrage** zeigt, was die innere Abfrage für jedes
Buch geliefert hat: den Durchschnittspreis der Kategorie dieses Buchs. `x.category_id = b.category_id` ist
die Verbindung. Sie liest `b`, eine Tabelle der äußeren Abfrage, deshalb führt die Datenbank die
Unterabfrage für jede äußere Zeile erneut aus. Danach wird der Preis mit dem Wert dieser Zeile verglichen.
Sechs der 16 Bücher bleiben übrig.

`books b` und `books x` sind dieselbe Tabelle, die Aliase sind hier also keine Dekoration: Sie halten die
beiden auseinander. `b` ist die Zeile, die gerade geprüft wird, `x` sind die Zeilen, über die der
Durchschnitt gebildet wird.

Such Buch 13, „Untitled Draft“. Es hat keine Kategorie, die Unterabfrage vergleicht `x.category_id` also
mit NULL, findet keine Zeilen, und AVG von nichts ist NULL. Ein Preis ist nie größer als NULL, das Buch
wird entfernt.

## EXISTS: gibt es mindestens eine?

Oft brauchst du aus der Unterabfrage gar keinen Wert, sondern nur die Antwort auf „gibt es etwas?“. Genau
das macht **EXISTS**: Es ist TRUE, wenn die Unterabfrage mindestens eine Zeile findet, und FALSE, wenn sie
keine findet.

<StepPlayer sql={examples.pending} start="where" />

Für jeden Kunden sucht die Unterabfrage eine Bestellung mit dem Status `pending`. Drei Kunden haben eine:
Mia Wong, Lucas Martin und Hannah Klein. Was die Unterabfrage auswählt, ist egal, es zählt nur, ob eine
Zeile zurückkommt. `SELECT 1` ist die übliche Schreibweise dafür; jeder andere Wert ergäbe dasselbe.
Anders als ein JOIN kann EXISTS einen Kunden nicht verdoppeln, wenn er mehrere offene Bestellungen hat:
Jeder Kunde wird nur einmal geprüft.

## NOT EXISTS

Setzt du NOT davor, bekommst du das Gegenteil: Kunden, zu denen keine Zeile gefunden wird.

<SqlPanel snippet={notExists} />

Das ist der Anti-Join aus dem LEFT-JOIN-Modul, nur anders geschrieben: die beiden Kunden, die noch nie
bestellt haben, Oliver Smith und Jonas Weber.

Im vorigen Modul hast du gesehen, dass `NOT IN` kaputtgeht, sobald die Liste ein NULL enthält. `NOT EXISTS`
hat diese Falle nicht. Es fragt nur, ob eine Zeile gefunden wurde, und ein NULL kann ohnehin nichts
treffen. Probier es bei den Mitarbeitern: Wer hat keine Untergebenen? Die `manager_id` der Inhaberin ist
NULL, und es funktioniert trotzdem.

<SqlPanel snippet={noReports} />

Die vier Mitarbeiter, an die niemand berichtet: Aylin Demir, Marco Ricci, Ben Ortiz und Paula Kim.

## Eine korrelierte Unterabfrage in SELECT

Eine korrelierte Unterabfrage, die einen Wert liefert, kann auch in der SELECT-Liste stehen, als eigene
Spalte:

<SqlPanel snippet={inSelect} />

Jeder Kunde erscheint mit seiner Anzahl an Bestellungen, die beiden ohne Bestellung bekommen 0. Vergleiche
das mit `LEFT JOIN` plus `COUNT(o.id)` aus Kapitel 7: gleiches Ergebnis, anderer Weg.

<TryThis>

- Welche Autoren haben mindestens ein Buch mit `stock = 0`? Nimm `EXISTS` auf `books`.
- Welche Kategorien haben keine Bücher? Nimm `NOT EXISTS`.
- Zeige jeden Mitarbeiter mit der Zahl der Personen, die ihm unterstellt sind.
- Finde das teuerste Buch jeder Kategorie: `price = (SELECT MAX(x.price) …)` für die eigene Kategorie.

</TryThis>

**Dialekt-Hinweis:** Korrelierte Unterabfragen und EXISTS funktionieren in PostgreSQL, SQLite und MySQL
gleich. Sie lesen sich wie „führe für jede Zeile diese Abfrage aus“, aber das ist nur deine Denkweise. Die
Datenbank darf sie auch klüger ausführen, zum Beispiel wie einen Join. Das Ergebnis ist immer dasselbe.

**Zum Mitnehmen:** Eine korrelierte Unterabfrage nutzt eine Spalte der äußeren Zeile und läuft deshalb
einmal pro Zeile; Aliase halten die beiden Kopien einer Tabelle auseinander. `EXISTS` fragt nur, ob die
Unterabfrage irgendeine Zeile findet, und `NOT EXISTS` findet Zeilen ohne Partner, ohne NULL-Falle.
