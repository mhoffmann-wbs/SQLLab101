<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const badSort = "SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'category' FROM categories ORDER BY LENGTH(name)";
	const wrapped = "SELECT name, kind FROM (SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'category' FROM categories) AS t ORDER BY LENGTH(name), name";
	const limited = 'SELECT city FROM customers UNION SELECT country FROM authors ORDER BY 1 LIMIT 5';
	const three = "SELECT country FROM authors UNION SELECT country FROM customers UNION SELECT 'Peru'";
	const fullJoin = {
		sql: 'SELECT c.name, b.title FROM books b FULL JOIN categories c ON c.id = b.category_id',
		mysql: 'SELECT c.name, b.title FROM books b LEFT JOIN categories c ON c.id = b.category_id UNION SELECT c.name, b.title FROM books b RIGHT JOIN categories c ON c.id = b.category_id',
		features: ['fullJoin']
	};
	const mixed = {
		sql: "SELECT country FROM authors UNION SELECT country FROM customers INTERSECT SELECT 'UK'",
		features: ['setOpPrecedence']
	};
</script>

Eine Mengenoperation liefert dir eine zusammengeführte Liste. Oft willst du sie in sinnvoller Reihenfolge
oder nur ihre ersten Zeilen. Die Regel ist einfach: **ORDER BY** und **LIMIT** stehen ganz am Ende und
gelten für das ganze kombinierte Ergebnis, nicht für das letzte SELECT.

<StepPlayer sql={examples.sorted} start="orderBy" />

Zuerst laufen beide Abfragen, und UNION ALL stapelt ihre Zeilen: 8 Autoren und 5 Kategorien ergeben 13
Zeilen. Erst dann sortiert ORDER BY alle 13 gemeinsam nach `name`, sodass die Kategorien Cooking und
Fiction zwischen den Autoren landen. Die Spalte `kind` ist die Beschriftung aus dem ersten Modul dieses
Kapitels.

## Wonach du sortieren kannst

Nach dem letzten SELECT gibt es keine Tabelle mehr, nur noch das kombinierte Ergebnis. ORDER BY darf also
nur dessen Spalten benutzen: den **Namen** aus der ersten Abfrage (`name`) oder die **Position** (`ORDER BY
1`). Ein Ausdruck wie `LENGTH(name)` ist ein Fehler:

<SqlPanel snippet={badSort} />

PostgreSQL meldet „invalid UNION/INTERSECT/EXCEPT ORDER BY clause“, SQLite „1st ORDER BY term does not
match any column in the result set“. Brauchst du so eine Sortierung, packe das kombinierte Ergebnis wie in
Kapitel 8 in eine Unterabfrage und sortiere außen:

<SqlPanel snippet={wrapped} />

## LIMIT zählt auf dem kombinierten Ergebnis

LIMIT funktioniert genauso. Hier der Anfang einer sortierten Liste aus Städten und Ländern:

<SqlPanel snippet={limited} />

Du bekommst 5 Zeilen. Ein Kunde hat keine Stadt, deshalb enthält die Liste ein NULL. Wo es einsortiert
wird, hängt vom Dialekt ab: PostgreSQL stellt NULL aufsteigend ans Ende, es taucht in den ersten 5 also
nicht auf, und die Liste beginnt mit Berlin, Brazil, Germany, Hamburg und Japan. SQLite stellt NULL an den
Anfang, die NULL-Zeile steht also vor Berlin, und Japan fällt heraus.

## Mehr als zwei Abfragen

Du kannst beliebig viele Abfragen verketten. Ohne Klammern werden sie von links nach rechts kombiniert:

<SqlPanel snippet={three} />

Die 7 Länder der Autoren und die der Kunden ergeben zusammen 9 verschiedene Länder. Peru ist neu, das
Ergebnis hat also 10 Zeilen.

## FULL JOIN für MySQL nachbauen

In Kapitel 7 hast du gesehen, dass MySQL kein FULL OUTER JOIN kennt. Eine Mengenoperation schließt die
Lücke: Ein LEFT JOIN behält jedes Buch, ein RIGHT JOIN jede Kategorie, und UNION führt beide zusammen.
Stelle den Dialekt auf MySQL, um dessen Version zu sehen:

<SqlPanel snippet={fullJoin} />

Der LEFT JOIN bringt das Buch ohne Kategorie, „Untitled Draft“. Der RIGHT JOIN bringt die leere Kategorie
Poetry. Alle anderen Zeilen stehen in beiden Ergebnissen, und UNION (nicht UNION ALL) entfernt diese
Doppelten. Du bekommst 17 Zeilen, genau wie beim FULL JOIN.

<TryThis>

- Zeige die fünf teuersten und die fünf günstigsten Bücher in einer Liste. LIMIT in einem Zweig braucht eine abgeleitete Tabelle: `SELECT * FROM (SELECT title, price FROM books WHERE price IS NOT NULL ORDER BY price DESC LIMIT 5) AS a UNION ALL SELECT * FROM (… ASC LIMIT 5) AS b`.
- Sortiere die Liste aus Autoren und Kategorien erst nach `kind`, dann nach `name`.
- Sortiere dieselbe Liste mit `ORDER BY 2 DESC` nach Position. Was ändert sich?

</TryThis>

**Dialekt-Hinweis:** Verschiedene Operatoren in einer Abfrage zu mischen ist die Stelle, an der sich die
Dialekte unterscheiden. Sieh dir die Reihenfolge der Schritte an:

<StepPlayer sql={examples.precedence} start="setop" />

<SqlPanel snippet={mixed} />

PostgreSQL und MySQL rechnen INTERSECT zuerst, wie Punkt vor Strich: die Länder der Autoren UNION (die
Länder der Kunden INTERSECT 'UK'). Das Ergebnis sind alle 7 Länder der Autoren. SQLite geht einfach von
links nach rechts: (Autoren UNION Kunden) INTERSECT 'UK'. Das Ergebnis ist nur UK. Verlass dich nicht
darauf. Zerlege eine gemischte Operation mit WITH (Kapitel 8) in Schritte, dann steht die Reihenfolge
da und ist überall gleich.

**Zum Mitnehmen:** ORDER BY und LIMIT am Ende gelten für das ganze kombinierte Ergebnis, und sortieren
kannst du nur nach dessen Spalten (Name oder Position); für alles andere nimm eine Unterabfrage. Mehrere
Abfragen werden von links nach rechts kombiniert, ein LEFT JOIN UNION ein RIGHT JOIN ersetzt in MySQL den
FULL JOIN, und gemischte Operatoren zerlegst du am besten in Schritte.
