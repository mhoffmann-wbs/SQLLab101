<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import Race from './Race.svelte';
	import examples from './examples.ts';
	import { create } from './panels.ts';
</script>

Denk an das Register hinten in einem dicken Buch. Um jede Seite über „Glas“ zu finden, liest du das Buch nicht von der ersten bis zur letzten Seite: Du schlägst „Glas“ in der alphabetischen Liste nach und springst zu den Seiten, die dort stehen. Ein **Index** in der Datenbank funktioniert genauso. Ohne Index hat die Datenbank keine Abkürzung. Eine Tabelle speichert ihre Zeilen in keiner nützlichen Reihenfolge. Um die Bücher zu finden, die 13.50 kosten, muss sie **jede Zeile** lesen und prüfen:

<StepPlayer sql={examples.scan} start="where" />

Der **WHERE**-Schritt prüft alle 16 Bücher nacheinander und behält eins. Das ist ein **Full Scan** (PostgreSQL nennt ihn _Seq Scan_, einen sequenziellen Scan). Bei 16 Zeilen dauert das keine Zeit. Bei 16 Millionen Zeilen werden 16 Millionen Zeilen gelesen, um eine zu finden, und das bei jeder Abfrage von Neuem.

## Eine sortierte Liste mit Zeigern: der B-Baum

Ein Index ist eine zweite Struktur neben der Tabelle. Er enthält die Werte einer Spalte **in sortierter Reihenfolge** und neben jedem Wert einen Zeiger auf seine Zeile. Sortiert ist der Schlüssel: In einer sortierten Liste kannst du in die Mitte springen und weißt sofort, ob du nach links oder rechts musst. Die übliche Art von Index ist in allen drei Datenbanken ein **B-Baum**. Die sortierten Einträge sind in kleine Blöcke aufgeteilt, die **Blätter**. Darüber sitzt ein **Wurzel**-Knoten, der nur sagt, welches Blatt welchen Wertebereich abdeckt. Hier ist ein Index auf `books.price` mit vier Blättern:

<Lesson />

Wähle einen Preis und verfolge die Suche. Die Wurzel vergleicht ihn mit ihren Schlüsseln und schickt die Suche zu einem Blatt. Das Blatt enthält den Wert und die Zeilen-ID, und erst dann wird die Tabelle angefasst, und zwar nur für genau die passenden Zeilen. Die Datenbank liest 2 Index-Knoten und 1 Zeile statt 16 Zeilen. Wechsle zu **price &gt;=**: Die Suche springt zum ersten passenden Eintrag und läuft nach rechts an den Blättern entlang, die in Reihenfolge gehalten werden. Deshalb hilft ein Index auch bei Bereichen (`&gt;`, `BETWEEN`) und bei ORDER BY.

Zieh jetzt am Regler. Ein Full Scan wächst mit der Tabelle: zehnmal so viele Zeilen, zehnmal so viel Arbeit. Ein B-Baum bekommt nur dann eine neue Ebene, wenn die Ebenen darunter voll sind, und jeder Knoten fasst Hunderte von Einträgen. Drei Ebenen reichen für Millionen Zeilen, vier Ebenen für eine Milliarde. Das ist der ganze Trick hinter schnellen Suchen in großen Tabellen.

<TryThis>

- Wähle einen Preis, den kein Buch hat (20.00). Wie viele Blätter liest die Suche, bevor sie die Antwort kennt?
- Stell den Dialekt oben auf SQLite um. Wohin rutscht das Buch ohne Preis (NULL)?
- Bei **price &gt;=**: Welcher Preis führt dazu, dass der Lauf alle vier Blätter liest? Vergleiche die Zahlen mit dem Full Scan.

</TryThis>

## Einen Index anlegen

Einen Index legst du mit **CREATE INDEX** an, mit einem Namen sowie der Tabelle und der Spalte. Der Name ist dir überlassen; üblich ist Tabelle, Spalte und `_idx`. Danach fragst du die Tabelle genau wie vorher ab:

<SqlPanel snippet={create.snippet} fresh />

Das Ergebnis ist dieselbe Zeile wie ohne Index. Das ist eine Regel, die du dir merken solltest: **Ein Index ändert nie, was eine Abfrage liefert**, nur wie die Datenbank es findet. Du nennst den Index auch nicht in der Abfrage. Die Datenbank entscheidet selbst, ob sie ihn benutzt. Das nächste Modul zeigt, wie du diese Entscheidung sehen kannst.

## Spielt das eine Rolle? Ein Rennen

Bei 16 Büchern kannst du keinen Unterschied messen. Deshalb hier eine größere Tabelle: Jedes Mal, wenn jemand die Seite eines Buchs öffnet, protokolliert der Laden einen Besuch, mit dem Buch und der Zahl der Sekunden, die die Person geblieben ist. Das Rennen unten erzeugt 200.000 Besuche, zählt die Besuche, die genau 123 Sekunden dauerten, legt einen Index auf `seconds` an und zählt noch einmal:

<Race />

Die Suche ohne Index liest alle 200.000 Zeilen. Mit dem Index liest sie ein paar Knoten und die passenden Einträge. Die genauen Zeiten hängen von deinem Computer ab, aber der Unterschied beträgt meist mehr als das Zehnfache, und er wächst mit der Tabelle. Auch das Anlegen des Index dauert eine Weile: Die Datenbank muss alle 200.000 Werte einmal sortieren. Danach hält sie den Index bei jedem INSERT, UPDATE und DELETE aktuell, und das ist der Preis eines Index (mehr dazu im dritten Modul).

**Dialekt-Hinweis:** `CREATE INDEX name ON table (column)` ist in PostgreSQL, SQLite und MySQL gleich, und alle drei bauen standardmäßig einen B-Baum. Sie unterscheiden sich in Details, die du selten siehst: Eine Index-Seite fasst in PostgreSQL 8 KB, in SQLite 4 KB und in MySQL 16 KB, und ein aufsteigender Index hält NULL in PostgreSQL hinter dem größten Wert, in SQLite und MySQL dagegen vor dem kleinsten (die Lektion oben folgt dem Dialekt-Schalter).

**Fazit:** Ohne Index liest ein WHERE jede Zeile der Tabelle (ein **Full Scan**). Ein **Index** hält die Werte einer Spalte sortiert in einem **B-Baum**, sodass eine Suche in wenigen Schritten von der Wurzel über das Blatt zur Zeile führt, selbst in einer riesigen Tabelle, und Bereiche an den sortierten Blättern entlanglaufen. `CREATE INDEX books_price_idx ON books (price)` legt einen an. Ein Index ändert die Geschwindigkeit einer Abfrage, nie ihr Ergebnis, und die Datenbank entscheidet selbst, wann sie ihn benutzt.
