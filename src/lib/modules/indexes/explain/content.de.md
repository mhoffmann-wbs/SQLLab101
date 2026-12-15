<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { scan, byKey, join, small, noSeqScan, big } from './panels.ts';
</script>

SQL sagt, **was** du willst, nie, **wie** es gefunden wird. Bevor eine Abfrage läuft, entscheidet ein Teil der Datenbank, der **Planer** (oder Optimierer), wie: die ganze Tabelle lesen oder einen Index nutzen, welche Tabelle eines Joins zuerst kommt, wie sortiert wird. Das Ergebnis ist der **Abfrageplan**. Setzt du **EXPLAIN** vor eine Abfrage, zeigt dir die Datenbank den Plan, statt die Abfrage auszuführen:

<SqlPanel snippet={scan.snippet} fresh />

Jede Datenbank gibt ihren Plan in einem eigenen Format aus, und das Panel oben zeigt den passenden Befehl für den gewählten Dialekt. In PostgreSQL ist **Seq Scan on books** ein Full Scan, und die Zeile **Filter** ist die Bedingung, die für jede Zeile geprüft wird. SQLite schreibt **SCAN books**. Beides heißt: Jede Zeile wird gelesen. Auf `price` gibt es keinen Index, also geht es nicht anders. Suche jetzt ein Buch über seinen Primärschlüssel:

<SqlPanel snippet={byKey.snippet} fresh />

Diesmal sagt PostgreSQL **Index Scan using books_pkey** mit einer **Index Cond**, und SQLite sagt **SEARCH books USING INTEGER PRIMARY KEY**. Zu jedem Primärschlüssel gehört ein Index, also springt die Datenbank direkt zu Buch 7. Als Faustregel: _Seq Scan_ / _SCAN_ liest alles, _Index Scan_ / _SEARCH_ springt.

## Ein Plan, Teil für Teil

Mit Joins werden Pläne länger. Hier ist der Plan für die Bestellungen von Kunde 1, mit dem Namen des Kunden aus einem Join. Wähle einen Teil aus, um zu lesen, was er bedeutet:

<Lesson />

Ein PostgreSQL-Plan ist ein **Baum**. Der Schritt ganz oben liefert das Ergebnis, und jedes `->` darunter ist ein Schritt, der ihn beliefert. Lies ihn von innen nach außen: Die am tiefsten eingerückten Schritte laufen zuerst. Hier findet die Datenbank Kunde 1 über den Index des Primärschlüssels und durchsucht dann für diesen einen Kunden alle Bestellungen und behält die, deren `customer_id` 1 ist. Die Zahlen in Klammern sind **Schätzungen**, keine Messungen: Der Planer schätzt Zeilen und Kosten aus Statistiken und wählt den Plan mit den niedrigsten geschätzten Kosten. Der Plan von SQLite ist kürzer: eine Zeile pro Tabelle, in der Reihenfolge der Schleifen. Führ den Plan selbst aus:

<SqlPanel snippet={join.snippet} fresh />

<TryThis>

- Ändere `WHERE c.id = 1` in `WHERE c.name = 'Emma Schulz'`. Welche Zeile ändert sich, und warum? (`name` hat keinen Index.)
- Schreib in PostgreSQL **EXPLAIN ANALYZE** statt EXPLAIN. Es führt die Abfrage wirklich aus und ergänzt bei jedem Schritt die tatsächliche Zeit und die tatsächliche Zeilenzahl. Vergleich `rows=6` mit der echten Zahl der Bestellungen von Kunde 1.
- Entferne die WHERE-Zeile. Nutzt der Plan den Primärschlüssel trotzdem?

</TryThis>

## Warum nutzt er meinen Index nicht?

Leg jetzt einen Index auf `price` an und sieh dir den Plan der ersten Abfrage noch einmal an:

<SqlPanel snippet={small.snippet} fresh />

SQLite nutzt den neuen Index sofort: **SEARCH books USING INDEX books_price_idx (price&gt;?)**. PostgreSQL sagt weiter **Seq Scan**, und das ist richtig. Die 16 Bücher passen auf eine Seite der Tabellendatei. Diese eine Seite zu lesen ist billiger, als erst den Index zu lesen und danach trotzdem die Tabellenseite. PostgreSQL schätzt die Kosten beider Pläne und nimmt den billigeren, deshalb ignoriert es auf kleinen Tabellen oft einen Index. Das ist kein Fehler in deinem Index.

Um zu prüfen, ob ein Index genutzt werden **könnte**, kannst du PostgreSQL kurz anweisen, Full Scans zu meiden. Die Einstellung `enable_seqscan = off` lässt einen Seq Scan extrem teuer aussehen (sie gilt bis zum Ende der Sitzung; hier beginnt jeder Lauf frisch):

<SqlPanel snippet={noSeqScan.snippet} fresh />

Jetzt steht im Plan **Index Scan using books_price_idx**: Der Index passt zur Abfrage. Hätte der Plan weiter einen Seq Scan gezeigt, mit der Zeile **Disabled: true** darunter, hätte kein Index helfen können. Nutze diese Einstellung nur für solche Experimente, nie, um echte Abfragen „schneller“ zu machen. Auf einer großen Tabelle wählt PostgreSQL den Index von selbst. Hier ist die Tabelle visits aus dem Rennen, 200.000 Zeilen, mit einem Index auf `seconds`:

<SqlPanel snippet={big.snippet} fresh />

PostgreSQL wählt einen **Bitmap Index Scan**: Er sammelt zuerst die Positionen aller 334 passenden Zeilen aus dem Index und liest dann diese Tabellenseiten in der Reihenfolge, in der sie gespeichert sind (**Bitmap Heap Scan**). Das ist eine Variante der Index-Suche für den Fall, dass mehr als eine Handvoll Zeilen passt. SQLite sagt einfach **SEARCH … USING INDEX**.

<TryThis>

- Ändere im letzten Panel `seconds = 123` in `seconds > 10`. Jetzt passt fast jede Zeile. Welchen Plan wählt jede Datenbank?
- Entferne im Panel darüber die Zeile `CREATE INDEX` und führ es in PostgreSQL noch einmal aus. Was sagt der Plan jetzt?

</TryThis>

**Dialekt-Hinweis:** PostgreSQL und MySQL nutzen `EXPLAIN`, SQLite nutzt `EXPLAIN QUERY PLAN`; in SQLite listet ein einfaches `EXPLAIN` stattdessen die Bytecode-Anweisungen auf niedriger Ebene auf. MySQL gibt eine Tabelle mit einer Zeile pro Tabelle aus: Die Spalte **type** sagt, wie die Tabelle gelesen wird (`ALL` ist ein Full Scan, `ref`, `range` und `const` nutzen einen Index), **key** nennt den Index und **rows** ist die Schätzung. `EXPLAIN ANALYZE` gibt es in PostgreSQL und in MySQL (ab 8.0.18). Es führt die Anweisung wirklich aus, sei also bei einem UPDATE oder DELETE vorsichtig damit. SQLite und MySQL haben keine Einstellung wie `enable_seqscan`.

**Fazit:** **EXPLAIN** zeigt den Plan, den die Datenbank gewählt hat. _Seq Scan_ / _SCAN_ liest die ganze Tabelle; _Index Scan_ / _SEARCH_ / _Bitmap Index Scan_ nutzen einen Index. Ein PostgreSQL-Plan ist ein Baum, der von innen nach außen gelesen wird, mit **geschätzten** Kosten und Zeilen; SQLite listet eine Zeile pro Tabelle auf. PostgreSQL wählt den billigsten Plan, den es schätzen kann, und das ist auf einer winzigen Tabelle oft der Full Scan, auch wenn ein Index existiert.
