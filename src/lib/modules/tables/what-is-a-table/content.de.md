<script>
	import Lesson from './Lesson.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
</script>

Eine Datenbank speichert ihre Daten in **Tabellen**. Eine Tabelle sieht aus wie eine Tabellenkalkulation
mit strengen Regeln: Jede **Zeile** ist ein Ding (hier: ein Buch), jede **Spalte** ist eine Angabe dazu
(Titel, Autor, Preis), und jede **Zelle** enthält genau einen Wert.

<Lesson />

<TryThis>

- Wähle **Zeile** und fahre über die Tabelle. Warum leuchtet jeweils eine ganze Zeile auf?
- Wähle **Spalte** und fahre über einen Preis. Welche anderen Zellen gehören zur selben Spalte?
- Die Bücher 1 und 4 haben dieselbe `author_id`. Was unterscheidet sie trotzdem?

</TryThis>

Die Tabelle oben ist eine echte Tabelle in einer kleinen Buchladen-Datenbank, die direkt hier in deinem
Browser läuft. Daten fragst du mit **SQL** ab. Drücke **Ausführen**, um die ganze Tabelle `books` zu sehen:

<SqlPanel snippet="SELECT * FROM books;" />

**Fazit:** Eine Zeile ist ein Datensatz, eine Spalte ist ein Merkmal, und die Spalte `id` macht jede Zeile eindeutig.
