<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import examples, { setup } from './examples.ts';

	const tagged = String.raw`${setup};
CREATE TABLE tags (
  id INTEGER PRIMARY KEY,
  label TEXT NOT NULL
);
CREATE TABLE book_tags (
  book_id INTEGER,
  tag_id INTEGER,
  PRIMARY KEY (book_id, tag_id)
);
INSERT INTO tags (id, label) VALUES
  (1, 'cosy'), (2, 'classic'), (3, 'crime'),
  (4, 'not cosy'), (5, 'cosy-crime'), (6, 'travel');
INSERT INTO book_tags (book_id, tag_id) VALUES
  (1, 1), (1, 2), (2, 3), (2, 4),
  (3, 5), (4, 2), (4, 6), (5, 1);
SELECT b.title
FROM books_flat b
JOIN book_tags bt ON bt.book_id = b.id
JOIN tags t ON t.id = bt.tag_id
WHERE t.label = 'cosy'
ORDER BY b.id;
SELECT t.label, COUNT(*) AS books
FROM tags t
JOIN book_tags bt ON bt.tag_id = t.id
GROUP BY t.label
ORDER BY books DESC, t.label`;
	const lines = String.raw`CREATE TABLE order_lines (
  order_id INTEGER,
  book_id INTEGER,
  quantity INTEGER,
  book_title TEXT,
  PRIMARY KEY (order_id, book_id)
);
INSERT INTO order_lines
  (order_id, book_id, quantity, book_title)
SELECT oi.order_id, oi.book_id, oi.quantity, b.title
FROM order_items oi
JOIN books b ON b.id = oi.book_id;
UPDATE order_lines
SET book_title = 'The Silent Shore 2'
WHERE order_id = 1 AND book_id = 1;
SELECT book_id, book_title, COUNT(*) AS order_lines
FROM order_lines
WHERE book_id = 1
GROUP BY book_id, book_title
ORDER BY book_title`;
	const price = String.raw`SELECT oi.order_id, b.title, oi.unit_price,
       b.price AS list_price
FROM order_items oi
JOIN books b ON b.id = oi.book_id
WHERE b.price <> oi.unit_price
ORDER BY oi.order_id`;
	const cities = String.raw`SELECT city, country, COUNT(*) AS customers
FROM customers
WHERE city IS NOT NULL
GROUP BY city, country
ORDER BY city`;
	const drift = String.raw`UPDATE customers
SET country = 'Deutschland'
WHERE id = 1;
SELECT city, country, COUNT(*) AS customers
FROM customers
WHERE city = 'Berlin'
GROUP BY city, country
ORDER BY country`;
	const strict = String.raw`CREATE TABLE cities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL
);
INSERT INTO cities (id, name, country) VALUES
  (1, 'Berlin', 'Germany'), (2, 'Hamburg', 'Germany'),
  (3, 'Munich', 'Germany'), (4, 'London', 'UK'),
  (5, 'Manchester', 'UK'), (6, 'Rome', 'Italy');
CREATE TABLE customers3 (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city_id INTEGER REFERENCES cities (id)
);
INSERT INTO customers3 (id, name, city_id)
SELECT c.id, c.name, ci.id
FROM customers c
LEFT JOIN cities ci ON ci.name = c.city;
SELECT c.name, ci.name AS city, ci.country
FROM customers3 c
LEFT JOIN cities ci ON ci.id = c.city_id
ORDER BY c.id`;
</script>

Im letzten Modul hast du gesehen, was schiefgeht, wenn alles in einer großen Tabelle steht: die Anomalien.
**Normalformen** sind Faustregeln, mit denen du sie vermeidest. Jede Regel beseitigt eine Art von Wiederholung. Die
formalen Definitionen brauchst du nicht; ein Beispiel aus dem Buchladen pro Regel genügt.

Dafür brauchst du nur eine Idee: Eine Spalte **hängt von** einer anderen **ab**, wenn du aus der zweiten die erste
ableiten kannst (**funktionale Abhängigkeit**). Kennst du die `book_id`, kennst du den Titel. Kennst du die `city`, kennst du das Land.

## 1NF: ein Wert pro Zelle

Eine Zelle enthält einen Wert. Keine Listen in einer Textspalte und keine Spaltengruppen, die sich wiederholen, wie `author1`, `author2`, `author3`.

Hier ist eine Tabelle `books_flat`, die alle Tags eines Buchs in eine Textzelle presst. Du suchst alle gemütlichen (cosy) Bücher:

<StepPlayer sql={examples.cosy} {setup} start="where" />

Der Schritt **FROM** zeigt die fünf Bücher. Im Schritt **WHERE** bestehen die Zeilen 1, 2, 3 und 5 den Test, also kommen
vier Bücher zurück. Nur die Bücher 1 und 5 sind cosy. Buch 2 hat den Tag `not cosy`, Buch 3 den Tag `cosy-crime`: Beide enthalten den
Text `cosy`, deshalb kann `LIKE '%cosy%'` sie nicht unterscheiden. Und zu zählen, wie viele Bücher jeder Tag hat, wäre noch schlimmer: Du müsstest die Texte zerschneiden.

Die Lösung kennst du von den Many-to-many-Beziehungen: Tags bekommen eine eigene Tabelle, verbunden über eine Verknüpfungstabelle. Das Panel baut sie und fragt noch einmal. Diesmal stimmt die Antwort, und das Zählen pro Tag ist ein gewöhnliches GROUP BY:

<SqlPanel snippet={tagged} fresh />

Das erste Ergebnis nennt genau zwei Bücher: _The Silent Shore_ und _The Salt Road_. Das zweite zählt `cosy` und `classic` je zweimal, `not cosy` und `cosy-crime` sind eigene Tags.

<TryThis>

- Ändere im StepPlayer `'%cosy%'` in `'cosy'`. Welche Bücher bestehen jetzt, und welches cosy Buch verlierst du?
- Füge im Panel `(5, 2)` zu den Werten von `book_tags` hinzu. Was ändert sich bei der Zahl für `classic`?
- Warum kannst du demselben Buch denselben Tag nicht zweimal geben? (Schau auf den Primärschlüssel von `book_tags`.)

</TryThis>

## 2NF: der ganze Schlüssel

Diese Regel zählt, wenn eine Tabelle einen **zusammengesetzten Schlüssel** hat: einen Primärschlüssel aus mehreren Spalten. Jede andere
Spalte muss vom **ganzen** Schlüssel abhängen, nicht nur von einem Teil.

Angenommen, der Buchladen würde Bestellzeilen mit einer Kopie des Titels speichern. Der Schlüssel ist `(order_id, book_id)`, aber `book_title` hängt nur von `book_id` ab: Egal in welcher Bestellung, Buch 1 ist immer _The Silent Shore_. Der Titel steht in jeder Zeile, die das Buch nennt. Das Panel baut diese Tabelle aus den echten Daten und ändert dann den Titel nur in einer Zeile:

<SqlPanel snippet={lines} fresh />

Buch 1 hat jetzt zwei Titel: Zwei Zeilen sagen _The Silent Shore_, eine _The Silent Shore 2_. Das ist die Änderungsanomalie aus dem letzten Modul. Die Lösung: Der Titel steht einmal in `books`. Eine Bestellzeile behält nur den Schlüssel und das, was die Bestellung selbst betrifft.

Die echte Tabelle `order_items` im Buchladen macht es richtig. Sie behält außerdem `unit_price`, und das ist kein Fehler. Der Preis zum Zeitpunkt des Verkaufs ist eine Tatsache über die Bestellzeile, nicht über das Buch. Der Listenpreis kann sich morgen ändern; die Bestellung darf es nicht. Bestellung 13 zeigt es:

<SqlPanel snippet={price} />

Bestellung 13 hat _Quiet Engines_ für 16.00 verkauft, unter dem Listenpreis von 18.00. Das ist eine andere Tatsache, also gehört sie in die Bestellzeile. Der Test lautet nicht „sieht der Wert aus wie eine andere Spalte?“, sondern „hängt er vom ganzen Schlüssel ab?“.

## 3NF: nichts als der Schlüssel

Keine Nichtschlüsselspalte darf von einer anderen Nichtschlüsselspalte abhängen. Sonst ist der Wert nur _über_ diese Spalte bekannt (eine **transitive Abhängigkeit**).

Die Tabelle `customers` des Buchladens verletzt diese Regel. `country` folgt aus `city`, und `city` aus dem Kunden. Gruppiere nach beiden:

<SqlPanel snippet={cities} />

Jede Stadt kommt mit genau einem Land vor, immer wieder: Berlin ist stets Germany. Das ist die Abhängigkeit, sichtbar in den Daten. Sie öffnet auch die Tür für die bekannte Anomalie: Wird nur ein Berliner Kunde geändert, hat die Stadt zwei Länder.

<SqlPanel snippet={drift} fresh />

Das strenge 3NF-Design hat eine Tabelle `cities` (Stadt, Land), und Kunden verweisen auf eine Stadt. Das Panel baut sie:

<SqlPanel snippet={strict} fresh />

Du bekommst dieselben Namen, Städte und Länder zurück, aber das Land jeder Stadt steht nur einmal. Schau dir allerdings Lucas Martin und Jonas Weber an: Sie haben keine Stadt, ihr Land geht verloren. In der echten Tabelle ist `country` Pflicht und `city` optional. Das strenge Design bräuchte das Land doch wieder beim Kunden, und das zeigt, dass diese Aufteilung nicht umsonst ist.

## Die drei Regeln in einem Bild

Wähle eine Normalform und vergleiche die Tabelle vor und nach der Korrektur:

<Lesson />

## Wann du aufhören darfst

Eine Faustregel zum Merken: jede Tatsache an genau einer Stelle: **der Schlüssel, der ganze Schlüssel und nichts als der Schlüssel.**

Normalisieren ist ein Werkzeug, kein Ziel. Der Buchladen lässt `city` und `country` bewusst zusammen:

- Abfragen bleiben einfach: Für eine Adresse brauchst du keinen Join.
- Die Daten ändern sich selten, die Anomalie schlägt also selten zu.
- Das Land eines Kunden ist oft eine eigene Tatsache (Rechnung, Versand) und nicht nur ein Nachschlagewert.

Entscheide bewusst. Brich eine Regel, wenn du weißt, welche Anomalie du in Kauf nimmst und warum. Brich sie nicht aus Versehen. Weiter aufzuteilen als nötig
kostet bei jeder Abfrage Joins, nicht aufzuteilen kostet Anomalien. Die Tabellen für `tags` und `books` waren es wert; die Tabelle für `cities` ist Ermessenssache.

<TryThis>

- Sieh dir `order_items` an: Warum ist `quantity` dort in Ordnung, obwohl es nicht zum Schlüssel gehört? (Hängt es vom ganzen Schlüssel ab?)
- Entferne im 2NF-Panel das `UPDATE`. Liefert die letzte Abfrage dann noch zwei Zeilen?
- Probiere die Idee aus `drift` mit einer anderen Stadt: Ändere das Land eines Londoner Kunden auf `England`. Wie ändert sich das gruppierte Ergebnis?

</TryThis>

**Dialekt-Hinweis:** Normalformen betreffen das Design, nicht die Syntax, deshalb sind sie in PostgreSQL, SQLite und MySQL gleich. Nur die
Anzeige unterscheidet sich: In der Abfrage zu Bestellung 13 zeigt PostgreSQL die Preise als `16.00` und `18.00`, SQLite als `16` und `18`.

**Fazit:** 1NF: ein Wert pro Zelle, keine Listen (nimm eine Verknüpfungstabelle). 2NF: jede Spalte hängt vom ganzen Schlüssel
ab (der Titel gehört nach `books`). 3NF: keine Spalte hängt von einer Nichtschlüsselspalte ab (eine Tabelle `cities`). Jede Regel beseitigt eine Wiederholung
und damit eine Anomalie. Hör auf, wenn die nächste Aufteilung mehr Joins kostet, als sie an Sicherheit bringt, und wisse, warum du es tust.
