<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples, { setup } from './examples.ts';

	const noRating = `${setup};
INSERT INTO reviews (id, book_id, body) VALUES (1, 1, 'No stars yet')`;
	const badRating = `${setup};
INSERT INTO reviews (id, book_id, rating) VALUES (1, 1, 6)`;
	const dupId = `${setup};
INSERT INTO reviews (id, book_id, rating) VALUES (1, 1, 5), (1, 2, 4)`;
	const dupPair = `${setup};
INSERT INTO reviews (id, book_id, rating, body) VALUES (1, 1, 5, 'Loved it');
INSERT INTO reviews (id, book_id, rating, body) VALUES (2, 1, 4, 'Loved it')`;
	const pairOk = `${setup};
INSERT INTO reviews (id, book_id, rating, body)
VALUES (1, 1, 5, 'Loved it'), (2, 2, 4, 'Loved it'), (3, 1, 4, 'Solid');
SELECT id, book_id, body FROM reviews`;
	const nulls = `${setup};
INSERT INTO reviews (id, book_id, rating, body) VALUES (1, 1, 5, NULL), (2, 1, 4, NULL);
SELECT id, book_id, body FROM reviews`;
	const defNull = `${setup};
INSERT INTO reviews (id, book_id, rating, helpful) VALUES (1, 1, 5, NULL), (2, 1, 4, 7);
INSERT INTO reviews (id, book_id, rating) VALUES (3, 2, 5);
SELECT id, helpful FROM reviews`;
	const update = `${setup};
INSERT INTO reviews (id, book_id, rating) VALUES (1, 1, 5);
UPDATE reviews SET rating = 0 WHERE id = 1`;
	const noId = {
		sql: `${setup};
INSERT INTO reviews (book_id, rating) VALUES (1, 5);
SELECT id, book_id, rating FROM reviews`,
		features: ['autoId']
	};
</script>

Eine Tabelle speichert nicht nur Zeilen, sie kann Zeilen auch **ablehnen**. Du deklarierst Regeln neben den Spalten,
und die Datenbank prüft jedes INSERT und UPDATE dagegen. Diese Regeln heißen **Constraints** (Einschränkungen). Hier ist die
Tabelle `reviews` noch einmal, jetzt mit Regeln:

```sql
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  rating INTEGER NOT NULL
    CHECK (rating BETWEEN 1 AND 5),
  body VARCHAR(200),
  helpful INTEGER DEFAULT 0,
  UNIQUE (book_id, body)
)
```

Wir fügen zwei Rezensionen ein und lassen `helpful` weg:

<StepPlayer sql={examples.add} {setup} start="insert" />

Die Tabelle wurde mit den Regeln oben angelegt (die Schritt-für-Schritt-Ansicht führt diese Anweisung vorher unsichtbar aus). Der Schritt **VALUES** zeigt, was du
getippt hast: vier Werte pro Zeile. Im nächsten Schritt kommen die Zeilen an, und `helpful` ist mit `0` gefüllt. Das hat
niemand getippt: Es ist der **DEFAULT**, der Wert, den eine Spalte bekommt, wenn das INSERT sie weglässt. Ohne DEFAULT wäre es NULL.

<TryThis>

- Klick auf **Abfrage ändern**, nimm `helpful` in die Spaltenliste auf und gib Rezension 1 den Wert `3`. Was zeigt die Tabelle?
- Füge eine dritte Zeile mit `rating` 6 hinzu. Was zeigt die Schritt-für-Schritt-Ansicht?
- Gib beiden Zeilen dieselbe `id`. Was hält das INSERT auf?

</TryThis>

## NOT NULL: ein Wert ist Pflicht

`rating` ist NOT NULL, jede Rezension braucht also eine Bewertung. Eine Rezension ohne Bewertung wird abgelehnt:

<SqlPanel snippet={noRating} fresh />

Der Fehler nennt die Spalte. Ohne NOT NULL würde dieselbe Zeile angenommen, und `rating` wäre NULL.

## CHECK: eine Bedingung muss gelten

`CHECK (rating BETWEEN 1 AND 5)` nimmt eine Zeile nur an, wenn die Bedingung TRUE ist. Sechs Sterne sind einer zu viel:

<SqlPanel snippet={badRating} fresh />

CHECK schützt auch bei UPDATE: Eine vorhandene Bewertung auf 0 zu setzen scheitert genauso.

<SqlPanel snippet={update} fresh />

Eine Bedingung, die NULL ergibt, besteht den CHECK, denn nur FALSE lehnt eine Zeile ab. Deshalb ist `rating` zusätzlich NOT NULL.

## PRIMARY KEY und UNIQUE: keine Duplikate

Ein PRIMARY KEY bedeutet NOT NULL **und** UNIQUE: Jede Zeile braucht eine Id, und keine Id darf zweimal vorkommen.

<SqlPanel snippet={dupId} fresh />

**UNIQUE** leistet dasselbe für andere Spalten. `UNIQUE (book_id, body)` betrifft das **Paar**: Derselbe Text zum
selben Buch kann nicht zweimal veröffentlicht werden.

<SqlPanel snippet={dupPair} fresh />

Derselbe Text bei einem anderen Buch ist in Ordnung, ebenso ein anderer Text beim selben Buch:

<SqlPanel snippet={pairOk} fresh />

Alle drei Zeilen werden angenommen. UNIQUE lässt außerdem NULL beliebig oft durch: Zwei NULL sind nicht „derselbe
Wert“, sondern zwei Unbekannte.

<SqlPanel snippet={nulls} fresh />

## DEFAULT, und der Unterschied zu NULL

Ein DEFAULT gilt nur, wenn du die Spalte **weglässt**. Schreibst du selbst NULL, bekommst du NULL:

<SqlPanel snippet={defNull} fresh />

Rezension 1 bekommt NULL (das hast du verlangt), Rezension 2 bekommt 7, Rezension 3 bekommt 0 (weggelassen).

<TryThis>

- Nimm im NOT-NULL-Feld `rating` mit dem Wert 3 wieder auf. Wird die Zeile angenommen?
- Ändere im PRIMARY-KEY-Feld die zweite Id auf 2. Jetzt werden beide Zeilen angenommen. Warum?
- Schreib im CHECK-Feld `5` statt `6`, dann `NULL`. Was passiert bei NULL, und welche Regel hält es auf?

</TryThis>

**Dialekt-Hinweis:** Alle drei Dialekte erzwingen NOT NULL, UNIQUE, PRIMARY KEY und CHECK, nur die Fehlertexte unterscheiden sich:
PostgreSQL meldet `new row for relation "reviews" violates check constraint "reviews_rating_check"`, SQLite
`CHECK constraint failed: rating BETWEEN 1 AND 5` und MySQL `Check constraint 'reviews_chk_1' is violated.` (MySQL
erzwingt CHECK seit Version 8.0.16.) Ein weiterer Unterschied: Eine Primärschlüssel-Spalte `id` vom Typ INTEGER wird in SQLite
automatisch nummeriert, selbst wenn du NULL übergibst. PostgreSQL und MySQL lehnen die fehlende Id hier ab, weil die Spalte nur dann
automatisch nummeriert wird, wenn du es so deklarierst:

<SqlPanel snippet={noId} fresh />

**Fazit:** Constraints sind Regeln, die die Tabelle für jede Zeile durchsetzt. NOT NULL verlangt einen Wert, UNIQUE (auch über
zwei Spalten) verbietet Duplikate, CHECK verlangt, dass eine Bedingung gilt, und PRIMARY KEY ist NOT NULL plus UNIQUE. DEFAULT
füllt einen Wert ein, wenn du die Spalte weglässt. Eine Zeile, die eine Regel bricht, lässt die ganze Anweisung scheitern.
