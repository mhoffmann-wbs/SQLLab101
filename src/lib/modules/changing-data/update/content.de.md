<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const check = String.raw`SELECT id, title, price FROM books WHERE category_id = 2;
UPDATE books SET price = ROUND(price * 1.1, 2) WHERE category_id = 2;
SELECT id, title, price FROM books WHERE category_id = 2`;
	const two = String.raw`UPDATE books SET price = price - 2, stock = stock + 10 WHERE id = 3;
SELECT id, title, price, stock FROM books WHERE id = 3`;
	const all = String.raw`UPDATE books SET stock = 0;
SELECT COUNT(*) AS books_in_stock FROM books WHERE stock > 0`;
	const fromSub = String.raw`CREATE TABLE deliveries (book_id INTEGER, quantity INTEGER);
INSERT INTO deliveries (book_id, quantity) VALUES (3, 10), (7, 5), (12, 8);
UPDATE books
SET stock = stock + (SELECT d.quantity FROM deliveries AS d WHERE d.book_id = books.id)
WHERE id IN (SELECT book_id FROM deliveries);
SELECT id, title, stock FROM books WHERE id IN (3, 7, 12)`;
	const german = String.raw`SELECT id, title, stock FROM books
WHERE author_id IN (SELECT id FROM authors WHERE country = 'Germany');
UPDATE books SET stock = stock + 10
WHERE author_id IN (SELECT id FROM authors WHERE country = 'Germany');
SELECT id, title, stock FROM books
WHERE author_id IN (SELECT id FROM authors WHERE country = 'Germany')`;
	const same = String.raw`UPDATE books SET stock = stock WHERE id < 4`;
	const back = {
		sql: String.raw`UPDATE books SET stock = 0 WHERE id = 3 RETURNING id, title, stock`,
		mysql: String.raw`UPDATE books SET stock = 0 WHERE id = 3;
SELECT id, title, stock FROM books WHERE id = 3`,
		mysqlEquivalent: String.raw`UPDATE books SET stock = 0 WHERE id = 3;
SELECT id, title, stock FROM books WHERE id = 3`,
		features: ['returning']
	};
</script>

Preise ändern sich, Bestände gehen aus, ein Kunde zieht in eine andere Stadt. Früher oder später musst du Werte ändern, die schon in einer Tabelle stehen. Das macht **UPDATE**: Es wählt Zeilen aus, genau wie WHERE in einem SELECT, und setzt dann neue Werte in ihnen.

```sql
UPDATE tabelle SET spalte = neuer_wert WHERE bedingung
```

Der neue Wert kann aus dem alten berechnet werden. Hier erhöht der Laden den Preis aller Science-Bücher um 10 Prozent:

<StepPlayer sql={examples.raise} start="update" />

Geh die Schritte durch. **UPDATE** zeigt die ganze Tabelle. **WHERE** gibt jeder Zeile ein Urteil, und nur Zeilen mit TRUE werden geändert. **SET** schreibt dann die neuen Werte: Eine geänderte Zelle zeigt den alten Wert durchgestrichen und den neuen fett. Die anderen Zeilen bleiben, wie sie waren. „The Weather Book“ ist ein Science-Buch ohne Preis (NULL). NULL mal 1.1 ist weiterhin NULL, die Zeile zählt also als geändert, sieht aber gleich aus.

`ROUND(…, 2)` hält den Preis bei zwei Nachkommastellen. Ohne es kann SQLite Werte wie 24.750000000000004 hinterlassen; siehe den Dialekt-Hinweis.

<TryThis>

- Klick auf **Abfrage ändern** und ersetze `1.1` durch `0.9`. Was passiert mit den Preisen?
- Ändere die Bedingung zu `WHERE price < 15`. Welche Zeilen werden jetzt geändert? Warum ist das Buch ohne Preis nicht dabei?
- Füge eine zweite Zuweisung hinzu: `SET price = ROUND(price * 1.1, 2), stock = stock + 1`.

</TryThis>

## Erst ansehen, dann ändern

UPDATE ändert die Daten sofort, und es gibt keinen Rückgängig-Knopf. Mach es dir deshalb zur Gewohnheit, vorher ein SELECT mit **demselben WHERE** auszuführen. Es zeigt dir genau die Zeilen, die du gleich änderst. Danach prüfst du das Ergebnis auf dieselbe Weise:

<SqlPanel snippet={check} fresh />

Das Panel führt drei Anweisungen aus und zeigt zu jeder ein Ergebnis: die 4 Science-Bücher, wie sie sind, die Meldung, dass 4 Zeilen geändert wurden, und die 4 Bücher noch einmal mit neuen Preisen. Führ es ein zweites Mal aus: Es startet wieder mit den Originaldaten, du bekommst also dieselben Zahlen. Panels, die Daten ändern, arbeiten auf einer Arbeitskopie und berühren nie die Datenbank der Lektionen.

## Mehrere Spalten, alte Werte

Mehrere Zuweisungen trennst du mit Kommas. Jeder Ausdruck auf der rechten Seite wird aus der **alten** Zeile berechnet, bevor etwas geschrieben wird:

<SqlPanel snippet={two} fresh />

„A Map of Tea“ kostet 9.99 und hat Bestand 0. Nach dem UPDATE kostet das Buch 7.99 und hat Bestand 10. Du kannst auch eine Spalte nutzen, um eine andere zu berechnen, zum Beispiel `SET stock = stock + 5, price = price + stock * 0.1`: Das `stock` in der Preisformel ist der alte Wert.

## Ohne WHERE ändert sich jede Zeile

Lässt du das WHERE weg, ist die Bedingung „immer wahr“:

<SqlPanel snippet={all} fresh />

Alle 16 Bücher bekommen den Bestand 0, und die Zählung danach ergibt 0. Ein vergessenes WHERE gehört zu den häufigsten Fehlern bei UPDATE, und deshalb führst du erst das SELECT aus. Lösch im Step-through oben das WHERE aus der Abfrage und schau dir die Schritte an: Der WHERE-Schritt fehlt, und die Erklärung sagt, dass jede Zeile geändert wird.

## Zeilen per Unterabfrage auswählen

Die Bedingung darf eine Unterabfrage enthalten. Hier bekommt jedes Buch einer deutschen Autorin oder eines deutschen Autors 10 Exemplare mehr im Bestand:

<SqlPanel snippet={german} fresh />

Die innere Abfrage findet die Autoren aus Germany (2 und 6). Das UPDATE ändert 4 Bücher: Die Bestände 4, 2, 1 und 5 werden zu 14, 12, 11 und 15.

## Werte aus einer anderen Tabelle

Bisher kam jeder neue Wert aus der Zeile selbst. Oft kommt er aus einer anderen Tabelle. Eine Lieferung ist
angekommen, und die kleine Tabelle `deliveries` listet, wie viele Exemplare pro Buch gekommen sind: 10 von
Buch 3, 5 von Buch 7 und 8 von Buch 12. Der Bestand dieser drei Bücher soll um genau diese Zahl steigen:

<StepPlayer sql={examples.delivery} {setup} start="update" />

UPDATE verbindet `deliveries` mit `books`, damit jedes Buch die `quantity` seiner Lieferung lesen kann. In
PostgreSQL und SQLite steht die andere Tabelle in einem **FROM** nach SET, und das WHERE verknüpft die beiden:
Erst wird jedes Buch mit jeder Lieferung kombiniert (16 × 3 = 48 Zeilen), dann behält WHERE die 3 Paare, die
zusammengehören. MySQL schreibt den Join direkt nach UPDATE, mit **JOIN … ON**, vor SET. So oder so ändert SET
nur die Bücher, die eine Lieferung gefunden haben: „A Map of Tea“ geht von 0 auf 10, „Bread and Time“ von 2 auf
7, „Night Kitchen Notes“ von 8 auf 16. Die anderen 13 Bücher bleiben, wie sie sind.

<TryThis>

- Klicke auf **Abfrage ändern** und setze den Bestand nur auf die gelieferte Zahl: `SET stock = d.quantity`.
- Ändere die Bedingung, die die Tabellen verknüpft (nach WHERE, in MySQL nach ON), auf `d.quantity > 6`. Jetzt passt jedes Buch zu zwei Lieferungen. Wovor warnt dich der Schritt SET?

</TryThis>

Dasselbe geht mit einer Unterabfrage in SET, die jeder Dialekt versteht. Die Unterabfrage liest die Menge für
das aktuelle Buch; das WHERE sorgt dafür, dass sich nur Bücher mit Lieferung ändern. Dieses Panel legt die
Tabelle `deliveries` zuerst an, damit du sie siehst:

<SqlPanel snippet={fromSub} fresh />

<TryThis>

- Entferne die Zeile mit `WHERE`. Was passiert mit dem Bestand der 13 Bücher ohne Lieferung, und warum?

</TryThis>

**Dialekt-Hinweis:** ein paar Details unterscheiden sich zwischen den Dialekten.

- **Geänderte Zeilen:** Hat eine Zeile schon den Wert, den du setzt, zählen PostgreSQL und SQLite sie trotzdem mit. MySQL zählt nur Zeilen, deren Werte sich wirklich ändern, und meldet für die Abfrage unten „Rows matched: 3 Changed: 0“.
- **RETURNING:** PostgreSQL und SQLite geben die geänderten Zeilen direkt im UPDATE zurück. MySQL kennt kein RETURNING; führ danach ein SELECT aus.
- **Zuweisungen in einem SET:** PostgreSQL und SQLite berechnen jeden Ausdruck aus der alten Zeile. MySQL arbeitet von links nach rechts und nutzt Werte, die schon aktualisiert sind: Bei `SET a = a + 1, b = a` bekommt `b` das neue `a`. Verlass dich nicht darauf.
- **Dezimalzahlen:** `price * 1.1` wird in PostgreSQL und MySQL auf zwei Nachkommastellen gerundet, weil `price` NUMERIC(10,2) ist. SQLite speichert das volle Ergebnis, zum Beispiel 24.750000000000004 statt 24.75. Deshalb rundet das Beispiel.
- **Aliase:** `UPDATE books b SET …` ist in SQLite ein Syntaxfehler. Schreib `UPDATE books AS b SET …`, das funktioniert überall.
- **Eine andere Tabelle im UPDATE:** PostgreSQL und SQLite schreiben `UPDATE books SET … FROM deliveries AS d WHERE …`, MySQL schreibt `UPDATE books JOIN deliveries AS d ON … SET …`. Die Unterabfrage in SET funktioniert in allen dreien.

<SqlPanel snippet={{ sql: same, features: ['updateCount'] }} fresh />

<SqlPanel snippet={back} fresh />

**Fazit:** UPDATE … SET … WHERE ändert die Zeilen, die WHERE auswählt, und die neuen Werte können aus den alten berechnet werden. Werte aus einer anderen Tabelle kommen über einen Join (FROM, in MySQL JOIN) oder eine Unterabfrage in SET dazu. Ohne WHERE ändert sich jede Zeile. Führ vorher ein SELECT mit demselben WHERE aus.
