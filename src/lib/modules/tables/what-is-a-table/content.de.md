<script>
	import Lesson from './Lesson.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
</script>

Eine Datenbank speichert ihre Daten in **Tabellen**. Eine Tabelle sieht aus wie eine Tabellenkalkulation
mit strengen Regeln: Jede **Zeile** ist ein Ding (hier: ein Buch), jede **Spalte** ist eine Angabe dazu
(Titel, Autor, Jahr, Preis), und jede **Zelle** enthält genau einen Wert.

<Lesson />

<TryThis>

- Wähle **Zeile** und fahre über die Tabelle. Warum leuchtet jeweils eine ganze Zeile auf?
- Wähle **Spalte** und fahre über einen Preis. Welche anderen Zellen gehören zur selben Spalte?
- Zwei Bücher haben denselben Autor. Was unterscheidet sie? Sieh dir die Spalte `id` an.

</TryThis>

**Fazit:** Eine Zeile ist ein Datensatz, eine Spalte ist ein Merkmal, und die Spalte `id` macht jede Zeile eindeutig.
