<script>
	import Lesson from './Lesson.svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const authors = String.raw`SELECT a.name, COUNT(b.id) AS books
FROM authors a
LEFT JOIN books b ON b.author_id = a.id
GROUP BY a.id, a.name
ORDER BY a.id`;
	const textCol = String.raw`CREATE TABLE tagged_books (
  id INTEGER PRIMARY KEY,
  title VARCHAR(60) NOT NULL,
  tags VARCHAR(100)
);
INSERT INTO tagged_books (id, title, tags) VALUES
  (1, 'The Silent Shore', 'cosy, classic'),
  (3, 'A Map of Tea', 'cosy, travel'),
  (5, 'The Salt Road', 'classic, travel');
SELECT title FROM tagged_books WHERE tags = 'cosy';
SELECT title FROM tagged_books
WHERE tags LIKE '%cosy%' ORDER BY id`;
	const dupTag = `${setup};
INSERT INTO book_tags (book_id, tag_id) VALUES (1, 1)`;
	const badTag = `${setup};
INSERT INTO book_tags (book_id, tag_id) VALUES (1, 9)`;
	const details = String.raw`CREATE TABLE book_details (
  book_id INTEGER PRIMARY KEY,
  isbn VARCHAR(20) NOT NULL UNIQUE,
  pages INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO book_details (book_id, isbn, pages)
VALUES (1, '978-0-00-000001-0', 320),
       (2, '978-0-00-000002-7', 240);
SELECT b.title, d.pages
FROM books b JOIN book_details d ON d.book_id = b.id
ORDER BY b.id`;
	const detailsTwice = `${details};
INSERT INTO book_details (book_id, isbn, pages)
VALUES (1, '978-0-00-000009-6', 200)`;
</script>

Bevor du Tabellen anlegst, entscheidest du, **wie sie zusammenhängen**. Jede Verbindung zwischen zwei Tabellen gehört zu einer von drei Arten, und jede Art hat einen Standardweg, sie zu bauen. Zwei davon nutzt du im Buchladen schon.

<Lesson />

Klick auf `books`: Die Tabelle hat zwei Fremdschlüssel, `author_id` und `category_id`. Klick auf `order_items`: Das Diagramm sagt, dass sie `orders` und `books` verbindet. Das ist die zweite Art, weiter unten.

## Eins-zu-viele: der Schlüssel steht auf der Viele-Seite

Ein Autor schreibt viele Bücher, aber jedes Buch hat genau einen Autor. Der Fremdschlüssel kommt in die Tabelle der **Vielen**: `books.author_id` zeigt auf `authors.id`. Die Tabelle der „Eins“ braucht dafür keine Spalte, denn der Join findet die Bücher von der anderen Seite:

<SqlPanel snippet={authors} />

Jeder Autor erscheint einmal, mit der Zahl der Zeilen in `books`, die auf ihn zeigen. Rui Costa hat keine, und das ist in Ordnung: Nichts zwingt einen Autor, ein Buch zu haben. Dieselbe Regel gibt dir Kunden → Bestellungen und Bestellungen → order_items.

Setzt du den Schlüssel auf die falsche Seite, bekommst du eine Spalte mit mehreren Werten in einer Zelle, und dafür ist eine Spalte nicht gedacht. Frag also: „Welche Seite hat viele?“ und setz den Fremdschlüssel dorthin.

## Viele-zu-viele: eine Tabelle dazwischen

Ein Buch kann mehrere Tags haben („cosy“, „classic“), und ein Tag gehört zu vielen Büchern. Keine der beiden Tabellen kann dafür einen einzelnen Fremdschlüssel halten. Probier den naheliegenden Ausweg, eine Textspalte mit den Tags:

<SqlPanel snippet={textCol} fresh />

Das erste SELECT findet nichts: Der Wert ist `'cosy, classic'`, nicht `'cosy'`. `LIKE '%cosy%'` findet die Bücher, aber jetzt rätst du in Zeichenketten. Es würde auch einen Tag `'cosy-ish'` treffen, du kannst nicht alle Tags auflisten, und „cosy“ umzubenennen heißt, Text in vielen Zeilen zu ändern. Eine einzelne Spalte `tag` hilft auch nicht: Sie hält einen Tag pro Buch, und für den zweiten Tag brauchst du eine zweite Spalte, dann eine dritte.

Die Lösung ist eine dritte Tabelle. Sie hat **eine Zeile pro Paar** aus Buch und Tag, mit einem Fremdschlüssel zu jeder Seite. Sie heißt **Verknüpfungstabelle** (auch Zwischen- oder Link-Tabelle, englisch junction table). Eine kennst du schon: `order_items` verbindet `orders` und `books`. Für Tags sieht sie so aus:

```sql
CREATE TABLE tags (
  id INTEGER PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE
);
CREATE TABLE book_tags (
  book_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (book_id, tag_id),
  FOREIGN KEY (book_id) REFERENCES books (id),
  FOREIGN KEY (tag_id) REFERENCES tags (id)
)
```

Beide Tabellen gibt es jetzt, mit drei Tags und sieben Verbindungen (die Schritt-für-Schritt-Ansicht legt sie vorher unsichtbar an). Um ein Buch mit seinen Tags zu lesen, joinst du über die Verknüpfungstabelle: books → `book_tags` → `tags`.

<StepPlayer sql={examples.tagged} {setup} start="join" />

Geh die beiden **JOIN**-Schritte durch. Der erste hängt `book_tags` an `books`: Nur vier der 16 Bücher haben einen Tag, die anderen fallen heraus, und ein Buch mit zwei Tags wird zweimal getroffen. Der zweite JOIN schlägt zu jeder Verbindung den Namen des Tags nach. Das Ergebnis hat sieben Zeilen: „The Silent Shore“, „A Map of Tea“ und „The Salt Road“ haben je zwei Tags, „Night Kitchen Notes“ hat einen.

<TryThis>

- Klick auf **Abfrage ändern** und ergänze `WHERE t.name = 'cosy'`. Welche Bücher bleiben übrig?
- Mach beide `JOIN` zu `LEFT JOIN`. Wie viele Zeilen bekommst du jetzt, und was zeigen die Bücher ohne Tag?
- Ersetze `b.title` durch `COUNT(*) AS books` und ergänze `GROUP BY t.name`. Wie viele Bücher hat jeder Tag?

</TryThis>

## Die Verknüpfungstabelle schützt sich selbst

Ihr Primärschlüssel ist das **Paar** `(book_id, tag_id)`, also kann derselbe Tag nicht zweimal am selben Buch hängen:

<SqlPanel snippet={dupTag} fresh />

Die beiden Fremdschlüssel prüfen, dass beide Seiten existieren: Tag 9 gibt es nicht.

<SqlPanel snippet={badTag} fresh />

Eine Verknüpfungstabelle kann eigene Fakten über die Verbindung tragen, etwa `quantity` und `unit_price` in `order_items`: Sie gehören zum Paar, nicht zu einer Seite.

## Eins-zu-eins: selten, aber nützlich

Manchmal hat jede Zeile höchstens einen Partner: ein Buch, eine Zeile technischer Details. Du baust das wie eine Eins-zu-viele-Beziehung, aber der Fremdschlüssel ist **zugleich der Primärschlüssel** (oder UNIQUE), sodass keine zweite Zeile auf dasselbe Buch zeigen kann:

<SqlPanel snippet={details} fresh />

Die Details von Buch 1 und Buch 2 sind mit ihren Titeln verbunden. Eine zweite Detailzeile für Buch 1 wird abgelehnt:

<SqlPanel snippet={detailsTwice} fresh />

Meistens kannst du die Spalten einfach in die Haupttabelle legen. Eine eigene Tabelle lohnt sich, wenn die Daten optional sind (die meisten Zeilen wären NULL), selten gebraucht werden oder andere Zugriffsregeln haben.

**Dialekt-Hinweis:** Modellierung ist in allen Dialekten gleich: Eins-zu-viele, viele-zu-viele und eins-zu-eins entstehen aus Primärschlüsseln, Fremdschlüsseln und UNIQUE, wie im Kapitel über das Anlegen von Tabellen. Nur der Wortlaut der Fehler unterscheidet sich, zum Beispiel `duplicate key value violates unique constraint "book_tags_pkey"` in PostgreSQL und `UNIQUE constraint failed: book_tags.book_id, book_tags.tag_id` in SQLite.

**Fazit:** Eine Beziehung gehört zu einer von drei Arten. Eins-zu-viele: Der Fremdschlüssel steht auf der Viele-Seite. Viele-zu-viele: eine Verknüpfungstabelle mit zwei Fremdschlüsseln und einem Primärschlüssel über beide. Eins-zu-eins: ein Fremdschlüssel, der zugleich UNIQUE oder der Primärschlüssel ist. Presse nie mehrere Werte in eine Zelle.
