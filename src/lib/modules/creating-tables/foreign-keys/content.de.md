<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const create = {
		sql: String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books (id),
  rating INTEGER
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4);
SELECT r.id, b.title, r.rating
FROM reviews r JOIN books b ON b.id = r.book_id
ORDER BY r.id`,
		mysql: String.raw`CREATE TABLE reviews (
  id INT PRIMARY KEY,
  book_id INT NOT NULL,
  rating INT,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4);
SELECT r.id, b.title, r.rating
FROM reviews r JOIN books b ON b.id = r.book_id
ORDER BY r.id`,
		features: ['inlineReferences']
	};
	const missing = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 99, 5)`;
	const refuse = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 2, 4);
DELETE FROM books WHERE id = 16`;
	const tidy = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 2, 4);
DELETE FROM reviews WHERE book_id = 16;
DELETE FROM books WHERE id = 16;
SELECT COUNT(*) AS books_left FROM books`;
	const setnull = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE SET NULL
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, 16, 5), (2, 16, 3), (3, 2, 4);
DELETE FROM books WHERE id = 16;
SELECT * FROM reviews ORDER BY id`;
	const nullfk = String.raw`CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
);
INSERT INTO reviews (id, book_id, rating) VALUES (1, NULL, 5);
SELECT * FROM reviews`;
</script>

Im Buchladen zeigt `books.author_id` auf `authors.id`. Das ist ein **Fremdschlüssel**: eine Spalte, deren Werte in einer anderen Tabelle existieren müssen. Du hast über diese Spalte gejoint, und im Kapitel über das Ändern von Daten hast du gesehen, wie die Datenbank deshalb ein DELETE abgelehnt hat. Diese Regel wurde beim Anlegen der Tabelle festgelegt, und jetzt legst du selbst eine fest.

Sagen wir, der Laden will Kundenbewertungen. Jede Bewertung gehört zu einem Buch, also bekommt `reviews` eine Spalte `book_id`:

```sql
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER,
  FOREIGN KEY (book_id) REFERENCES books (id)
    ON DELETE CASCADE
);
```

`FOREIGN KEY (book_id) REFERENCES books (id)` heißt: Jede `book_id` muss eine `id` in `books` sein. Der letzte Teil, `ON DELETE CASCADE`, legt fest, was passiert, wenn ein Buch gelöscht wird. Hier gibt es drei Bewertungen: zwei für Buch 16, „The Weather Book“, das nie bestellt wurde, und eine für Buch 2. Lösch Buch 16:

<StepPlayer sql={examples.cascade} {setup} start="cascade" />

**FROM** und **WHERE** wählen Buch 16 aus, und **DELETE** streicht es durch. Der Schritt **ON DELETE** zeigt die andere Tabelle: Die zwei Bewertungen von Buch 16 sind durchgestrichen und mit „durch ON DELETE CASCADE gelöscht“ markiert. Bewertung 3 gehört zu einem anderen Buch und bleibt. Der Schritt „Tabelle danach“ zeigt `books` mit 15 Zeilen.

<TryThis>

- Klick auf **Abfrage ändern** und ersetze `16` durch `2`. Jetzt bekommst du einen Fehler: Buch 2 wurde bestellt, und `order_items` hat einen Fremdschlüssel auf `books` ohne CASCADE. Eine Kaskade gilt nur für den Fremdschlüssel, der sie verlangt.
- Setz wieder `16` ein und geh bis zu **ON DELETE**. Welche Bewertung ist nicht durchgestrichen, und warum?

</TryThis>

## Ein Wert muss existieren

Leg die Tabelle ohne Kaskade an und füll sie mit Bewertungen. Ein Join zeigt, dass jede Bewertung ein Buch hat:

<SqlPanel snippet={create} fresh />

Der Fremdschlüssel wird bei jeder Änderung geprüft. Eine Bewertung für ein Buch, das es nicht gibt, wird abgelehnt:

<SqlPanel snippet={missing} fresh />

PostgreSQL nennt die verletzte Regel, `reviews_book_id_fkey`; SQLite sagt nur „FOREIGN KEY constraint failed“. Es wird nichts eingefügt. Dieselbe Prüfung läuft bei UPDATE: Setzt du `book_id` auf ein fehlendes Buch, schlägt das fehl.

Die Regel gilt nur für Werte. Eine Fremdschlüsselspalte, die NULL erlaubt, darf leer bleiben: NULL heißt „kein Buch“, und das ist kein Verweis auf eine fehlende Zeile.

<SqlPanel snippet={nullfk} fresh />

## Was beim DELETE passiert

Jetzt die andere Richtung: Jemand löscht eine Zeile, auf die andere zeigen. Das Verhalten wählst du mit `ON DELETE`:

| Regel                | Was mit den Bewertungen eines gelöschten Buchs passiert |
| -------------------- | ------------------------------------------------------- |
| (keine)              | Das DELETE wird abgelehnt. Das ist der Standard.        |
| `ON DELETE CASCADE`  | Die Bewertungen werden mitgelöscht.                     |
| `ON DELETE SET NULL` | Die Bewertungen bleiben, ihre `book_id` wird NULL.      |

Ohne Regel schützt die Datenbank die Bewertungen. Das hast du im DELETE-Modul im Kapitel über Datenänderungen gesehen:

<SqlPanel snippet={refuse} fresh />

Buch 16 hat noch zwei Bewertungen, also scheitert das DELETE, und keine Zeile ändert sich. Um das Buch zu entfernen, löschst du zuerst seine Bewertungen:

<SqlPanel snippet={tidy} fresh />

`CASCADE` nimmt dir diesen Schritt ab, wie in der Schrittansicht oben. Nimm es für Zeilen, die ohne ihr Elternteil keinen Sinn ergeben: Bewertungen eines gelöschten Buchs, die Positionen einer gelöschten Bestellung.

`SET NULL` behält die Zeile, trennt aber die Verbindung. Die Spalte muss NULL erlauben, hier steht also kein `NOT NULL`:

<SqlPanel snippet={setnull} fresh />

Die Bewertungen 1 und 2 sind noch da, aber ihre `book_id` ist jetzt NULL. Nimm das, wenn die Zeile auch für sich etwas wert ist, etwa Bewertungen, die weiter in die Statistik eingehen sollen.

Ein Fremdschlüssel ist auch die Spalte, über die du joinst: `reviews.book_id = books.id`. Die Datenbank garantiert jetzt, dass jede `book_id` im Join ihr Buch findet: Keine Bewertung zeigt auf ein Buch, das es nicht gibt.

**Dialekt-Hinweis:** Fremdschlüssel funktionieren in den Dialekten etwas unterschiedlich.

- **Wo du ihn schreibst:** `book_id INTEGER REFERENCES books (id)` direkt an der Spalte funktioniert in PostgreSQL und SQLite. MySQL 8 akzeptiert die Zeile, ignoriert sie aber, es findet also keine Prüfung statt. Eine eigene Zeile `FOREIGN KEY (book_id) REFERENCES books (id)` funktioniert überall; die Beispiele oben nutzen sie.
- **SQLite prüft nur auf Wunsch:** SQLite setzt Fremdschlüssel nur nach `PRAGMA foreign_keys = ON` durch, bei jeder neuen Verbindung. Diese App schaltet es ein, du siehst also dasselbe Verhalten wie in PostgreSQL.
- **Fehlermeldungen:** Die Datenbanken lehnen dieselben Anweisungen ab, aber der Wortlaut unterscheidet sich, wie du oben gesehen hast.

**Fazit:** `FOREIGN KEY (spalte) REFERENCES tabelle (spalte)` lässt die Datenbank prüfen, dass jeder Wert in der anderen Tabelle existiert; NULL ist erlaubt, solange die Spalte nicht NOT NULL ist. Wird eine referenzierte Zeile gelöscht, ist die Vorgabe die Ablehnung. `ON DELETE CASCADE` löscht die abhängigen Zeilen mit, `ON DELETE SET NULL` behält sie und leert den Verweis.
