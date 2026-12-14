<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
</script>

Welche Autoren haben mindestens drei Bücher geschrieben? Du zählst die Bücher pro Autor mit GROUP BY, aber
die Bedingung betrifft die **Anzahl**, und die gibt es erst, wenn die Gruppen existieren. WHERE läuft
davor und kann sie nicht sehen (den Fehler hast du im ersten Modul gesehen). Dafür gibt es **HAVING**: Es
filtert **Gruppen**, nachdem sie gebildet wurden.

<StepPlayer sql={examples.prolific} start="groupBy" />

Geh weiter zu HAVING. Die Tabelle hat jetzt **eine Zeile pro Gruppe**: den Autor und die Anzahl, die
geprüft wird, als neu markiert. In der Spalte **Bedingung** bekommt jede Gruppe TRUE oder FALSE, genau wie
vorher die Zeilen bei WHERE. Nur die Gruppen mit TRUE bleiben. Zwei der sieben Autoren haben je drei
Bücher, und SELECT macht aus diesen beiden Gruppen das Ergebnis.

## WHERE und HAVING zusammen

Sie konkurrieren nicht, sie machen verschiedene Arbeit. WHERE entfernt **Zeilen** vor dem Gruppieren,
HAVING entfernt **Gruppen** danach.

<StepPlayer sql={examples.whereAndHaving} start="where" />

Zuerst wirft WHERE die ausverkauften Bücher raus. Dann bildet GROUP BY eine Gruppe pro Autor, und HAVING
behält die Gruppen, deren Exemplare sich auf mehr als 10 summieren. Die Faustregel: Betrifft eine Bedingung
eine einzelne Zeile, nimm WHERE; betrifft sie ein Aggregat einer Gruppe, nimm HAVING. WHERE ist außerdem
günstiger, weil es die Daten verkleinert, bevor das Gruppieren beginnt.

Die Reihenfolge wirkt sich auf das Ergebnis aus. Diese Abfrage zählt pro Autor nur die Bücher über 15:

<SqlPanel
snippet="SELECT author_id, COUNT(*) AS n FROM books WHERE price > 15 GROUP BY author_id HAVING COUNT(*) >= 2"
/>

Es werden nur die teuren Bücher gezählt, danach bleiben die Autoren mit mindestens zwei davon: zwei
Autoren. Ohne das WHERE würden alle 16 Bücher zählen, und alle sieben Autoren kämen durch.

<TryThis>

- Klicke im ersten Beispiel auf **Abfrage ändern** und ändere `>= 3` in `>= 2`. Wie viele Gruppen kommen
  durch?
- Probiere `HAVING COUNT(*) = 2` und `HAVING COUNT(*) &lt; 3`. Welche Autoren bekommst du?
- Entferne im zweiten Beispiel das WHERE. Ändern sich die Gruppen oder ihre Exemplare?
- Gruppiere `orders` nach `customer_id` und behalte die Kunden mit mindestens 3 Bestellungen.

</TryThis>

Führe es selbst auf der echten Datenbank aus:

<SqlPanel snippet={examples.prolific} />

## Aliasse in HAVING

Es ist verlockend, der Anzahl einen Namen zu geben und ihn in HAVING zu benutzen. Ob das geht, hängt vom
Dialekt ab:

<SqlPanel
snippet={{
		sql: 'SELECT author_id, COUNT(*) AS n FROM books GROUP BY author_id HAVING COUNT(*) >= 3',
		sqlite: 'SELECT author_id, COUNT(*) AS n FROM books GROUP BY author_id HAVING n >= 3',
		mysql: 'SELECT author_id, COUNT(*) AS n FROM books GROUP BY author_id HAVING n >= 3',
		features: ['aliasInHaving']
	}}
/>

**Dialekt-Hinweis:** HAVING läuft vor SELECT, der Alias `n` existiert also noch nicht, wenn HAVING
geprüft wird. PostgreSQL hält sich strikt daran und antwortet mit einem Fehler. SQLite und MySQL sind
großzügiger und akzeptieren den Alias. Das Aggregat zu wiederholen, `HAVING COUNT(*) >= 3`, funktioniert
überall und ist deshalb die sichere Gewohnheit.

**Zum Mitnehmen:** WHERE filtert Zeilen vor dem Gruppieren, HAVING filtert Gruppen danach, und nur HAVING
darf Aggregate benutzen. Eine Bedingung, die einzelne Zeilen betrifft, gehört in WHERE.
