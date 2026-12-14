<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const ambiguous = 'SELECT id, title, name FROM books b JOIN authors a ON a.id = b.author_id';
	const fixed = 'SELECT b.id, b.title, a.name FROM books b JOIN authors a ON a.id = b.author_id ORDER BY b.id';
</script>

Im Laden speichert ein Buch nur die Nummer seiner Autorin oder seines Autors: `books.author_id` ist ein
Fremdschlüssel, der auf `authors.id` zeigt. Das hält die Daten ordentlich, aber für eine Liste von Titeln
mit Autorennamen brauchst du beide Tabellen. Ein **JOIN** stellt sie nebeneinander. Lies ihn so: Suche zu
jeder Zeile der linken Tabelle die Zeilen der rechten Tabelle, bei denen die **ON**-Bedingung TRUE ist, und
klebe jedes Paar zusammen.

<StepPlayer sql={examples.withAuthor} start="join" />

Sieh dir den JOIN-Schritt an. Jede Spaltenüberschrift trägt den Alias ihrer Tabelle, `b` für books und `a`
für authors. Jedes Buch wird mit dem einen Autor gepaart, dessen `id` seiner `author_id` entspricht. Danach
wählt SELECT die zwei Spalten, die du wolltest. Das Ergebnis hat 16 Zeilen, eine pro Buch.

Zwei kleine Werkzeuge machen das lesbar:

- Ein **Tabellen-Alias**: Mit `books b` schreibst du in der ganzen Abfrage `b` statt `books`.
- Eine **qualifizierte Spalte**: `b.title` sagt, aus welcher Tabelle die Spalte kommt. Benutze sie bei jeder
  Spalte in einem Join, spätestens wenn zwei Tabellen eine Spalte mit gleichem Namen haben, wie hier `id`.

Jetzt zu den Autoren. Es gibt acht, aber Rui Costa hat kein Buch geschrieben. Kein Buch hat
`author_id = 8`, also findet er keinen Partner, und der **Inner Join** (einfaches `JOIN` heißt
`INNER JOIN`) wirft ihn raus. Zeilen ohne Partner sind in der Darstellung durchgestrichen. Auf der anderen
Seite gilt dasselbe: Ein Buch ohne Treffer würde ebenfalls verschwinden.

Die ON-Bedingung kann beliebig sein, nicht nur ein Schlüsselvergleich. Kombiniere einen Join mit WHERE, um
die Paare zu filtern:

<StepPlayer sql={examples.inCategory} start="join" />

Der Untitled Draft hat keine Kategorie (`category_id` ist NULL). NULL ist mit nichts gleich, also findet das
Buch keinen Partner und fliegt aus dem Join, noch bevor WHERE anfängt.

<TryThis>

- Ändere die erste Abfrage so, dass sie auch `a.country` zeigt. Wer schreibt aus Germany?
- Verbinde books mit categories und zeige `b.title` und `c.name`. Wie viele Zeilen kommen zurück, und welches Buch fehlt?
- Vertausche die Tabellen: `FROM authors a JOIN books b ON …`. Ändert sich das Ergebnis?
- Führe die mehrdeutige Abfrage unten aus. Setze dann `b.` und `a.` vor die Spalten, bis sie funktioniert.

</TryThis>

Wenn du nicht sagst, zu welcher Tabelle eine Spalte gehört, kann die Datenbank sich nicht zwischen den
beiden `id`-Spalten entscheiden:

<SqlPanel snippet={ambiguous} />

Qualifiziert funktioniert es:

<SqlPanel snippet={fixed} />

**Dialekt-Hinweis:** Alle drei Dialekte verbinden gleich, aber die Fehlermeldung bei einer mehrdeutigen
Spalte klingt verschieden: PostgreSQL sagt `column reference "id" is ambiguous`, SQLite
`ambiguous column name: id` und MySQL `Column 'id' in field list is ambiguous`. Außerdem darf die
Datenbank die verbundenen Zeilen ohne `ORDER BY` in beliebiger Reihenfolge liefern, und die Dialekte tun
das auch. Deshalb sortiert das Beispiel oben nach `b.id`.

**Zum Mitnehmen:** `JOIN … ON` paart die Zeilen zweier Tabellen überall dort, wo die Bedingung TRUE ist.
Gib jeder Tabelle einen kurzen Alias und qualifiziere deine Spalten. Ein Inner Join behält nur Zeilen, die
einen Partner gefunden haben.
