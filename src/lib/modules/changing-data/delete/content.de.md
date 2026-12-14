<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';

	const check = String.raw`SELECT id, title FROM books WHERE published_year < 2000;
DELETE FROM books WHERE published_year < 2000;
SELECT COUNT(*) AS books_left FROM books`;
	const all = String.raw`DELETE FROM order_items;
SELECT COUNT(*) AS items_left FROM order_items;
SELECT * FROM order_items`;
	const blocked = String.raw`DELETE FROM authors WHERE id = 1`;
	const children = String.raw`DELETE FROM order_items WHERE book_id IN (SELECT id FROM books WHERE author_id = 1);
DELETE FROM books WHERE author_id = 1;
DELETE FROM authors WHERE id = 1;
SELECT id, name FROM authors`;
	const unused = String.raw`DELETE FROM authors
WHERE id NOT IN (SELECT author_id FROM books);
SELECT id, name FROM authors`;
	const nulls = String.raw`DELETE FROM customers
WHERE id NOT IN (SELECT customer_id FROM orders) AND city <> 'Berlin';
SELECT id, name, city FROM customers WHERE id IN (8, 10)`;
	const back = {
		sql: String.raw`DELETE FROM books WHERE published_year < 2000 RETURNING id, title`,
		mysql: String.raw`DELETE FROM books WHERE published_year < 2000`,
		mysqlEquivalent: String.raw`DELETE FROM books WHERE published_year < 2000`,
		features: ['returning']
	};
</script>

Bücher werden nicht mehr gedruckt, Konten geschlossen, Testdaten müssen weg. **DELETE** entfernt ganze Zeilen. Es funktioniert wie UPDATE: WHERE wählt die Zeilen aus, und die Datenbank entfernt sie.

```sql
DELETE FROM tabelle WHERE bedingung
```

Hier entfernt der Laden alle Bücher, die vor dem Jahr 2000 erschienen sind:

<StepPlayer sql={examples.old} start="delete" />

**FROM** zeigt die Tabelle, **WHERE** gibt jeder Zeile ein Urteil, und **DELETE** streicht die Zeilen mit TRUE durch. Der letzte Schritt, „Tabelle danach“, zeigt, was übrig bleibt: 15 Zeilen. Betroffen ist nur „The Long Winter Market“ (1999). DELETE entfernt komplette Zeilen; willst du nur eine Spalte einer Zeile leeren, nimm UPDATE und setze sie auf NULL.

<TryThis>

- Klick auf **Abfrage ändern** und ersetze `2000` durch `2010`. Jetzt zeigt die Schrittansicht einen Fehler statt eines Ergebnisses. Buch 5 (2008) wurde schon bestellt: Der Abschnitt über Fremdschlüssel weiter unten erklärt, warum das den DELETE aufhält.
- Entferne das WHERE aus der Abfrage. Was sagt die Erklärung?
- Probier `WHERE price < 10`. Das Buch ohne Preis bleibt erhalten. Warum?

</TryThis>

## Erst ansehen, dann löschen

Die Gewohnheit von UPDATE gilt auch hier: Führ zuerst ein SELECT mit demselben WHERE aus. Zähl danach, was übrig ist.

<SqlPanel snippet={check} fresh />

Das erste Ergebnis listet das eine passende Buch auf, das DELETE meldet „1 row deleted“, und die Zählung danach ergibt 15 statt 16.

## Ohne WHERE ist die Tabelle leer

DELETE ohne WHERE entfernt jede Zeile. Die Tabelle selbst bleibt bestehen: Ihre Spalten und Regeln sind noch da, sie hat nur keine Zeilen mehr.

<SqlPanel snippet={all} fresh />

Alle 26 Zeilen von `order_items` werden gelöscht. Die Zählung ergibt 0, und `SELECT *` zeigt noch die vier Spaltennamen, aber keine Zeilen. (Die Tabelle selbst entfernst du mit DROP TABLE, das kommt in einem späteren Kapitel.)

## Fremdschlüssel schützen andere Zeilen

`books.author_id` zeigt auf `authors.id`. Ein Fremdschlüssel verspricht, dass jedes Buch einen Autor hat, den es gibt. Deshalb weigert sich die Datenbank, einen Autor zu löschen, auf den noch Bücher zeigen:

<SqlPanel snippet={blocked} fresh />

Autorin 1, Mara Quill, hat die Bücher 1 und 4 geschrieben. Das DELETE scheitert mit einem Fehler, und **nichts** wird gelöscht. PostgreSQL nennt die Regel und die Tabelle, die noch auf die Zeile zeigt; SQLite sagt nur „FOREIGN KEY constraint failed“.

Du hast zwei Auswege. Der erste: Lösch zuerst die Zeilen, die auf sie zeigen, von unten nach oben. Erst die Bestellpositionen ihrer Bücher, dann die Bücher, dann die Autorin.

<SqlPanel snippet={children} fresh />

Die Anweisungen löschen 5 Bestellpositionen, 2 Bücher und 1 Autorin. Das letzte SELECT zeigt 7 Autoren; Mara Quill ist weg. Überleg es dir gut, bevor du das im echten Betrieb tust, denn die Bestellpositionen gehören zu echten Bestellungen.

Der zweite Weg: Lösch nur Zeilen, auf die niemand zeigt. Eine Unterabfrage findet sie:

<SqlPanel snippet={unused} fresh />

Nur Rui Costa (Autor 8) hat keine Bücher, also wird nur diese Zeile gelöscht. `WHERE NOT EXISTS (SELECT 1 FROM books WHERE books.author_id = authors.id)` macht dasselbe.

## NULL in WHERE behält die Zeile

Wie beim SELECT wird eine Zeile nur gelöscht, wenn die Bedingung TRUE ist. Ist sie NULL, bleibt die Zeile:

<SqlPanel snippet={nulls} fresh />

Die Kunden 8 (Oliver Smith, Manchester) und 10 (Jonas Weber) haben noch nie bestellt. Olivers Stadt ist nicht Berlin, also wird er gelöscht. Jonas hat keine Stadt: `NULL <> 'Berlin'` ist NULL, nicht TRUE, seine Zeile bleibt also. Wolltest du ihn auch löschen, müsstest du das ausdrücklich verlangen: `OR city IS NULL`.

**Dialekt-Hinweis:** ein paar Details unterscheiden sich zwischen den Dialekten.

- **Fremdschlüssel in SQLite:** SQLite erzwingt Fremdschlüssel nur, wenn für die Verbindung `PRAGMA foreign_keys = ON` gesetzt ist. In dieser App ist es eingeschaltet, die Beispiele verhalten sich also wie in PostgreSQL.
- **RETURNING:** PostgreSQL und SQLite geben die gelöschten Zeilen direkt im DELETE zurück. MySQL kennt kein RETURNING.
- **Aliase:** `DELETE FROM books b WHERE …` ist in SQLite ein Syntaxfehler. `DELETE FROM books AS b WHERE …` funktioniert überall.
- **Fehlermeldungen:** Jede Datenbank, die Fremdschlüssel erzwingt, lehnt das DELETE ab, aber der Wortlaut unterscheidet sich. MySQL antwortet mit einem eigenen Fehlertext.

<SqlPanel snippet={back} fresh />

**Fazit:** DELETE FROM … WHERE entfernt die Zeilen, die WHERE auswählt; ohne WHERE leert es die Tabelle, aber die Tabelle bleibt. Fremdschlüssel verhindern, dass du Zeilen löschst, auf die andere noch zeigen: Entferne zuerst die abhängigen Zeilen oder lösche nur Zeilen ohne Verweise. Eine Bedingung mit NULL behält die Zeile.
