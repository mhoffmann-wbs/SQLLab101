<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const countStar = 'SELECT c.name, COUNT(*) AS books FROM categories c LEFT JOIN books b ON b.category_id = c.id GROUP BY c.id, c.name ORDER BY c.id';
	const sorted = 'SELECT a.name, b.title FROM authors a LEFT JOIN books b ON b.author_id = a.id ORDER BY a.id, b.id';
</script>

Ein Inner Join wirft Zeilen ohne Partner stillschweigend weg. Oft ist genau das unerwünscht: „Liste alle
Autoren“ soll auch den Autor enthalten, der noch nichts geschrieben hat. **LEFT JOIN** behält jede Zeile
der linken Tabelle, also der vor dem Wort JOIN. Findet eine Zeile keinen Partner, werden die Spalten der
rechten Tabelle mit NULL gefüllt.

<StepPlayer sql={examples.allAuthors} start="join" />

Such im JOIN-Schritt Rui Costa. Die Zeile wird nicht durchgestrichen, sondern bleibt, und die
Buchspalten tragen den Hinweis „mit NULL gefüllt“. Das Ergebnis hat 17 Zeilen: 16 Bücher plus Rui Costa
mit leerem Titel.

Jetzt kommt es auf die Reihenfolge der Tabellen an. Bei `authors a LEFT JOIN books b` bleiben die Autoren
erhalten. Schreibst du `books b LEFT JOIN authors a`, bleiben stattdessen die Bücher erhalten (und weil
jedes Buch einen Autor hat, käme nichts dazu).

## Finden, was fehlt

Zeilen mit NULL auf der rechten Seite sind genau die ohne Partner. Filtere auf eine Spalte der rechten
Tabelle, die sonst nie NULL ist, meist ihren Primärschlüssel, und du bekommst die einsamen Zeilen:

<StepPlayer sql={examples.noBooks} start="where" />

Dieses Muster heißt **Anti-Join**: „Autoren, zu denen es kein Buch gibt“. WHERE läuft nach dem Join und
sieht deshalb die NULLs, die LEFT JOIN eingefügt hat. Nimm `IS NULL`, nie `= NULL` (siehe Kapitel 4).

## Zählen mit einem LEFT JOIN

Welche Kategorie hat keine Bücher? Zähle pro Kategorie, und zwar eine Spalte der rechten Tabelle:

<StepPlayer sql={examples.perCategory} start="join" />

Bei Poetry steht 0. `COUNT(b.id)` überspringt NULLs, und die einzige Zeile von Poetry hat NULL in `b.id`.
Hättest du `COUNT(*)` geschrieben, würde diese eine aufgefüllte Zeile mitgezählt, und Poetry bekäme 1, was
falsch ist. Probier es unten aus.

<TryThis>

- Führe den Anti-Join für Kategorien aus: Welche Kategorie hat keine Bücher? Starte mit `categories c LEFT JOIN books b ON b.category_id = c.id`.
- Ändere `COUNT(b.id)` zu `COUNT(*)`. Welche Zeile ändert sich, und warum?
- Vertausche die Tabellen in der ersten Abfrage (`books b LEFT JOIN authors a`). Wie viele Zeilen bekommst du jetzt?
- Welche Kunden haben nie bestellt? Verbinde `customers` mit `orders` per LEFT JOIN.

</TryThis>

Hier ist die falsche Zählung, damit du Poetry mit 1 siehst:

<SqlPanel snippet={countStar} />

**Dialekt-Hinweis:** LEFT JOIN, der Anti-Join und COUNT verhalten sich in PostgreSQL, SQLite und MySQL
gleich. Anders ist die Reihenfolge der Zeilen, wenn du nicht sortierst: PostgreSQL liefert die Bücher der
Autoren tendenziell in der Reihenfolge der Tabelle `books`, SQLite gruppiert sie nach Autor. Wenn die
Reihenfolge zählt, sortiere selbst:

<SqlPanel snippet={sorted} />

**Zum Mitnehmen:** `LEFT JOIN` behält jede Zeile der linken Tabelle und füllt die rechte Seite mit NULL,
wo nichts passt. Mit `WHERE right.id IS NULL` findest du die Zeilen ohne Partner, und gezählt wird mit
`COUNT(right.id)`, nicht mit `COUNT(*)`.
