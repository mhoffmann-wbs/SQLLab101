<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const swapped = 'SELECT b.title, c.name AS category FROM categories c LEFT JOIN books b ON b.category_id = c.id ORDER BY c.id, b.id';
</script>

LEFT JOIN behält die einsamen Zeilen der linken Tabelle. **RIGHT JOIN** ist sein Spiegelbild: Er behält
jede Zeile der rechten Tabelle und füllt die linken Spalten mit NULL, wo nichts passt.

<StepPlayer sql={examples.right} start="join" />

Hier steht `books` links und `categories` rechts. Poetry hat keine Bücher, also bleibt es bestehen, und die
Buchspalten werden mit NULL gefüllt. Das Ergebnis hat 16 Zeilen: 15 Bücher mit Kategorie plus Poetry.

Schau genau hin: Der Untitled Draft taucht nicht auf. Er hat keine Kategorie, und ein RIGHT JOIN behält
Zeilen ohne Partner nur von der rechten Seite.

Ein RIGHT JOIN ist einfach ein LEFT JOIN mit vertauschten Tabellen. Diese Abfrage liefert dieselben
Zeilen:

<SqlPanel snippet={swapped} />

Deshalb schreiben viele nie RIGHT JOIN: Sie setzen die Tabelle, die sie behalten wollen, nach links und
nehmen LEFT JOIN, damit jede Abfrage gleich zu lesen ist.

## FULL JOIN: einsame Zeilen von beiden Seiten

**FULL JOIN** behält die einsamen Zeilen beider Tabellen.

<StepPlayer sql={examples.full.sql} start="join" />

Jetzt sind beide einsamen Zeilen da: der Untitled Draft mit leerer Kategorie und Poetry mit leerem Titel.
Das ergibt 17 Zeilen: 15 passende Paare plus je eine einsame Zeile von jeder Seite. Ein FULL JOIN ist
praktisch, um zwei Listen zu vergleichen: was nur in A steht, was nur in B steht und was in beiden.

<TryThis>

- Ersetze im RIGHT JOIN `RIGHT` durch `LEFT`. Welche Zeile erscheint statt Poetry, und welche verschwindet?
- Ergänze `WHERE b.title IS NULL` im FULL JOIN. Welche einsame Zeile bleibt übrig?
- Ergänze stattdessen `WHERE c.name IS NULL`. Welche bleibt jetzt übrig?
- Welche Joins würden dir den Untitled Draft liefern, aber nicht Poetry?

</TryThis>

Führe den FULL JOIN auf der echten Datenbank aus:

<SqlPanel snippet={examples.full} />

**Dialekt-Hinweis:** MySQL hat keinen FULL JOIN. Du baust ihn aus einem LEFT JOIN und einem RIGHT JOIN, die
mit `UNION` zusammengeklebt werden, das doppelte Zeilen entfernt. Wechsle den Dialekt auf MySQL, um diese
Form zu sehen (das Panel führt weiterhin die PostgreSQL-Version aus). Die Schritt-für-Schritt-Darstellung
oben versteht nur den einfachen `FULL JOIN`, deshalb zeigt sie im MySQL-Modus die Fehlermeldung, die MySQL
geben würde. SQLite unterstützt RIGHT und FULL JOIN seit Version 3.39.

**Zum Mitnehmen:** `RIGHT JOIN` ist ein `LEFT JOIN` mit vertauschten Tabellen. `FULL JOIN` behält die
Zeilen ohne Partner von beiden Seiten. MySQL hat keinen `FULL JOIN`: nimm `LEFT JOIN … UNION … RIGHT JOIN`.
