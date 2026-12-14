<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const contradiction = `${setup};
UPDATE sales_flat SET customer_city = 'Hamburg'
WHERE order_id = 3;
SELECT DISTINCT customer_name, customer_city
FROM sales_flat
ORDER BY customer_name, customer_city`;
	const delAnomaly = `${setup};
DELETE FROM sales_flat WHERE order_id = 2;
SELECT book_title, book_price FROM sales_flat
WHERE book_title = 'Numbers in the Rain'`;
	const insAnomaly = `${setup};
INSERT INTO sales_flat (book_title, book_price)
VALUES ('Winter Notes', 12.50)`;
	const fix = `${setup};
CREATE TABLE buyers (
  name VARCHAR(50) PRIMARY KEY,
  city VARCHAR(50)
);
CREATE TABLE titles (
  title VARCHAR(60) PRIMARY KEY,
  price DECIMAL(6, 2) NOT NULL
);
CREATE TABLE purchases (
  order_id INTEGER PRIMARY KEY,
  ordered_on DATE NOT NULL,
  buyer_name VARCHAR(50) NOT NULL,
  FOREIGN KEY (buyer_name) REFERENCES buyers (name)
);
CREATE TABLE purchase_lines (
  order_id INTEGER NOT NULL,
  book_title VARCHAR(60) NOT NULL,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (order_id, book_title),
  FOREIGN KEY (order_id) REFERENCES purchases (order_id),
  FOREIGN KEY (book_title) REFERENCES titles (title)
);
INSERT INTO buyers (name, city)
SELECT DISTINCT customer_name, customer_city FROM sales_flat;
INSERT INTO titles (title, price)
SELECT DISTINCT book_title, book_price FROM sales_flat;
INSERT INTO purchases (order_id, ordered_on, buyer_name)
SELECT DISTINCT order_id, ordered_on, customer_name FROM sales_flat;
INSERT INTO purchase_lines (order_id, book_title, quantity)
SELECT order_id, book_title, quantity FROM sales_flat;
UPDATE buyers SET city = 'Hamburg' WHERE name = 'Emma Schulz';
INSERT INTO titles (title, price) VALUES ('Winter Notes', 12.50);
SELECT p.order_id, p.ordered_on, b.name AS customer_name,
       b.city AS customer_city, t.title AS book_title,
       t.price AS book_price, l.quantity
FROM purchase_lines l
JOIN purchases p ON p.order_id = l.order_id
JOIN buyers b ON b.name = p.buyer_name
JOIN titles t ON t.title = l.book_title
ORDER BY p.order_id, t.title`;
</script>

Eine Tabelle mit allem wirkt einfach: Kunde, Bestellung, Buch, Preis, alles in einer Zeile. Es ist auch der Weg, der am häufigsten schiefgeht. Hier ist eine flache Tabelle `sales_flat` mit den Daten von vier Bestellungen aus dem Buchladen:

```sql
CREATE TABLE sales_flat (
  order_id INTEGER NOT NULL,
  ordered_on DATE NOT NULL,
  customer_name VARCHAR(50) NOT NULL,
  customer_city VARCHAR(50),
  book_title VARCHAR(60) NOT NULL,
  book_price DECIMAL(6, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (order_id, book_title)
)
```

Sieh dir die Zeilen an (die Schritt-für-Schritt-Ansicht füllt die Tabelle vorher unsichtbar): Emma Schulz und Berlin stehen auf fünf Zeilen, und „The Silent Shore“ mit dem Preis 14.90 steht auf zwei. Derselbe Fakt wird immer wieder gespeichert. Das nennt man **Redundanz**, und sie ist die Quelle des Ärgers. Angenommen, Emma zieht nach Hamburg, und jemand ändert ihre letzte Bestellung:

<StepPlayer sql={examples.move} {setup} start="update" />

**WHERE** wählt die drei Zeilen der Bestellung 3. **SET** gibt ihnen die Stadt Hamburg: Der alte Wert `Berlin` steht durchgestrichen da, der neue fett. Sieh jetzt in **Tabelle danach**: Die zwei Zeilen der Bestellung 1 sagen immer noch Berlin. Die Anweisung hat genau getan, was verlangt war, aber Emma wohnt jetzt in zwei Städten. Das ist die **Änderungsanomalie** (englisch update anomaly): Ein Fakt, der an vielen Stellen steht, muss überall geändert werden, und eine vergessene Zeile lässt die Daten sich selbst widersprechen.

<TryThis>

- Klick auf **Abfrage ändern** und ersetze `WHERE order_id = 3` durch `WHERE customer_name = 'Emma Schulz'`. Welche Zeilen ändern sich jetzt, und ist die Tabelle stimmig?
- Setz es zurück, ändere aber die Stadt von `order_id = 6` (Mia Wong) auf `'Leeds'`. Widerspricht sich etwas? Warum nicht?

</TryThis>

## Der Widerspruch in den Daten

Eine Abfrage kann ihn zeigen. `SELECT DISTINCT` listet jedes Paar aus Name und Stadt einmal auf. Eine stimmige Tabelle liefert eine Zeile pro Kunde:

<SqlPanel snippet={contradiction} fresh />

Emma erscheint zweimal, mit zwei Städten. Die Datenbank kann nicht sagen, welche stimmt, und du auch nicht.

## Zwei weitere Anomalien

Das Ändern ist nicht die einzige Stelle, an der es wehtut.

**Löschanomalie.** Liam Turners Bestellung 2 ist die einzige in der Tabelle, die „Numbers in the Rain“ enthält. Löschst du die Bestellung, verschwindet der Preis des Buchs mit:

<SqlPanel snippet={delAnomaly} fresh />

Das SELECT findet keine Zeile: Das Buch und sein Preis existierten nur innerhalb einer Bestellung. Das Löschen einer Bestellung sollte kein Buch löschen.

**Einfügeanomalie.** Der Laden bekommt ein neues Buch, „Winter Notes“, das noch niemand bestellt hat. Wohin damit? Die Tabelle kennt nur eine Art Zeile, eine Position einer Bestellung, und der Primärschlüssel braucht eine `order_id`:

<SqlPanel snippet={insAnomaly} fresh />

Das INSERT scheitert an `order_id`. Du kannst ein Buch (oder einen Kunden) nicht erfassen, bevor die erste Bestellung existiert. Ohne das NOT NULL müsstest du eine Schein-Bestellung speichern.

## Die Lösung: ein Fakt, ein Ort

Jeder Fakt gehört in eine eigene Tabelle, und die Tabellen zeigen per Fremdschlüssel aufeinander, wie im vorigen Modul. Kunden, Bücher, Bestellungen und Bestellpositionen bekommen je eine Tabelle. Die Daten musst du nicht neu tippen: `INSERT INTO … SELECT DISTINCT …` kopiert jede Art von Fakt einmal aus der flachen Tabelle. Danach ändert sich die Stadt an einer Stelle, ein neues Buch passt ohne Bestellung in `titles`, und ein Join liefert dir die flache Ansicht zurück, wann immer du sie brauchst:

<SqlPanel snippet={fix} fresh />

Nach dem Kopieren hat `buyers` 3 Zeilen (Emma einmal), `titles` 6, `purchases` 4 und `purchase_lines` 7. Emmas Stadt wurde mit einem UPDATE auf eine einzige Zeile geändert, und der letzte Join, der die sieben Zeilen von `sales_flat` liefert, zeigt Hamburg in allen Positionen von Emma. Das Buch „Winter Notes“ ist ohne Bestellung gespeichert. `DISTINCT` funktioniert hier, weil die wiederholten Fakten übereinstimmen; hätten zwei Zeilen für „The Silent Shore“ verschiedene Preise gehabt, hätte der Primärschlüssel von `titles` die zweite abgelehnt.

Hier sind die Namen die Schlüssel. Das ist eine Abkürzung für dieses Beispiel: Zwei Kunden können denselben Namen haben, deshalb nimmt der Buchladen eine `id`. Das nächste Modul fragt, was eine Tabelle genau „gut aufgeteilt“ macht, und gibt den Regeln einen Namen: die **Normalformen**.

**Dialekt-Hinweis:** Die Anomalien und die Lösung verhalten sich in PostgreSQL und SQLite gleich. Eins solltest du wissen: In SQLite darf eine Spalte eines zusammengesetzten PRIMARY KEY NULL enthalten, solange du nicht NOT NULL schreibst, während PostgreSQL Primärschlüssel-Spalten immer zu NOT NULL macht. Deshalb deklariert `sales_flat` NOT NULL ausdrücklich: Damit bekommst du in beiden einen Fehler (`null value in column "order_id" … violates not-null constraint` in PostgreSQL, `NOT NULL constraint failed: sales_flat.order_id` in SQLite).

**Fazit:** Ein Fakt, der in mehreren Zeilen steht, ist **redundant**. Redundanz verursacht drei Anomalien: die **Änderungsanomalie** (ein geänderter Fakt bleibt anderswo alt), die **Löschanomalie** (das Löschen des einen löscht einen anderen Fakt mit) und die **Einfügeanomalie** (ein Fakt lässt sich nicht ohne einen fremden speichern). Das Mittel: jeden Fakt in einer Tabelle halten und Tabellen per Fremdschlüssel verbinden. `INSERT … SELECT DISTINCT` verschiebt die Daten, ein Join setzt sie wieder zusammen.
