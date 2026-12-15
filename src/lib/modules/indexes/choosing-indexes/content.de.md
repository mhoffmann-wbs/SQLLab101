<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { list, fk, pending, secondColumn, lower, lowerFixed, drop } from './panels.ts';
</script>

Ein Index macht manche Abfragen schnell, aber er ist nicht umsonst, und er hilft nur Abfragen, die zu ihm passen. Bevor du einen anlegst, stell drei Fragen. Welche Abfragen sind langsam? Nach welchen Spalten suchen, joinen oder sortieren sie? Und passt ein Index auf diese Spalten wirklich zu diesen Abfragen? Dieses Modul geht die üblichen Fälle durch, und EXPLAIN zeigt jeweils die Antwort. (In PostgreSQL schalten die Panels Full Scans mit `enable_seqscan = off` ab, damit du auch auf den kleinen Buchladen-Tabellen siehst, ob ein Index passt.)

## Was du schon hast

Ein **Primärschlüssel** und jede **UNIQUE**-Spalte bekommen automatisch einen Index: Die Datenbank braucht ihn, um zu prüfen, dass sich kein Wert wiederholt. Hier sind die Indizes von `customers`:

<SqlPanel snippet={list.snippet} fresh />

PostgreSQL listet zwei: `customers_pkey` für `id` und `customers_email_key` für die UNIQUE-Spalte `email`. SQLite listet nur den Index für `email`, mit dem Namen `sqlite_autoindex_customers_1`. In SQLite ist ein `INTEGER PRIMARY KEY` die Zeilen-ID, nach der die Tabelle selbst sortiert ist, er braucht also keinen eigenen Index. Einen Kunden über `id` oder `email` nachzuschlagen ist schon schnell.

## Fremdschlüssel: der Index, den du selbst anlegen musst

Ein **Fremdschlüssel** bekommt in PostgreSQL und SQLite keinen Index, obwohl Joins genau diese Spalten benutzen. Im vorigen Modul las der Plan für „Kunde 1 und seine Bestellungen“ jede Bestellung, um die mit `customer_id = 1` zu finden. Leg einen Index auf den Fremdschlüssel und sieh noch einmal hin:

<SqlPanel snippet={fk.snippet} fresh />

Jetzt sind beide Schritte des Joins Suchen über einen Index: **Index Scan using orders_customer_idx** in PostgreSQL, **SEARCH o USING INDEX orders_customer_idx** in SQLite. Ein Index auf den Fremdschlüsseln, über die du joinst, ist der häufigste Index, den du selbst anlegen wirst.

## Mehrere Spalten: die Reihenfolge zählt

Ein Index kann mehrere Spalten enthalten. `CREATE INDEX orders_status_date_idx ON orders (status, ordered_on)` sortiert die Einträge nach `status` und innerhalb jedes Status nach `ordered_on`, wie ein Telefonbuch, das nach Nachname und dann nach Vorname sortiert ist. Wähle eine Abfrage und sieh, welche Einträge sie braucht:

<Lesson />

Eine Bedingung auf die **erste** Spalte findet einen lückenlosen Abschnitt von Einträgen, und eine Bedingung auf beide Spalten grenzt diesen Abschnitt weiter ein. Innerhalb des Abschnitts liegen die Datumswerte schon in der richtigen Reihenfolge, also braucht „offene Bestellungen, älteste zuerst“ keinen zusätzlichen Sortierschritt. Eine Bedingung nur auf die **zweite** Spalte ist über alle Status verstreut: genauso, wie dir ein nach Nachname sortiertes Telefonbuch nicht hilft, alle zu finden, die „Anna“ heißen. Hier ist der erste Fall:

<SqlPanel snippet={pending.snippet} fresh />

Ein Index-Schritt und sonst nichts: kein **Sort** in PostgreSQL und kein **USE TEMP B-TREE FOR ORDER BY** in SQLite. SQLite sagt sogar **COVERING INDEX**: Der Index enthält jede Spalte, die die Abfrage braucht (`id` ist Teil jedes Eintrags), also wird die Tabelle gar nicht gelesen. Jetzt der zweite Fall:

<SqlPanel snippet={secondColumn.snippet} fresh />

SQLite sagt **SCAN … USING COVERING INDEX**: Es liest den ganzen Index von Anfang bis Ende, also einen Full Scan einer kleineren Struktur. PostgreSQL (ab Version 18) zeigt hier einen Index Scan, aber es ist ein _Skip Scan_: Er springt für jeden Status einmal in den Index. Das lohnt sich nur, wenn die erste Spalte wenige verschiedene Werte hat. Die Faustregel: **Setz die Spalte, die du mit = prüfst, nach vorn**, danach die Spalte, die du mit einem Bereich prüfst oder nach der du sortierst.

<TryThis>

- Füge im letzten Panel `status = 'shipped' AND` in die WHERE-Zeile ein. Wie ändert sich der Plan in SQLite?
- Leg den Index stattdessen als `(ordered_on, status)` an und führe beide Panels noch einmal aus. Welcher Abfrage hilft er jetzt?

</TryThis>

## Eine Funktion versteckt die Spalte

Ein Index speichert die Werte einer Spalte. Eine Bedingung, die die Spalte zuerst verändert, wie `LOWER(email)`, fragt nach anderen Werten, also kann der Index auf `email` nicht helfen:

<SqlPanel snippet={lower.snippet} fresh />

PostgreSQL fällt auf einen **Seq Scan** zurück, selbst mit abgeschalteten Full Scans (**Disabled: true**), und SQLite sagt **SCAN customers**. Dasselbe passiert bei Rechnungen (`price * 2 > 40`) und bei einem LIKE-Muster, das mit `%` beginnt. Wenn du eine solche Bedingung oft schreibst, indiziere den Ausdruck selbst:

<SqlPanel snippet={lowerFixed.snippet} fresh />

Der Index speichert jetzt für jede Zeile `LOWER(email)`, und der Plan benutzt ihn. Die Bedingung muss genau zum indizierten Ausdruck passen: `LOWER(email)` nutzt diesen Index, `UPPER(email)` nicht.

## Was ein Index kostet

Jeder Index ist eine sortierte Kopie seiner Spalten. Er braucht Platz, und **jedes INSERT, jedes DELETE und jedes UPDATE einer indizierten Spalte** muss auch den Index ändern. Bei fünf Indizes auf einer Tabelle bedeutet eine neue Zeile sechs Schreibvorgänge. Indiziere also, wonach deine Abfragen wirklich suchen, joinen und sortieren, und nicht vorsichtshalber jede Spalte. Auch hilft ein Index wenig bei einer Spalte mit nur wenigen verschiedenen Werten, etwa `status` allein: Wenn ein Wert auf die Hälfte der Tabelle passt, ist es billiger, die Tabelle zu lesen, und der Planer weiß das. Einen Index, den du nicht mehr brauchst, entfernst du mit **DROP INDEX**:

<SqlPanel snippet={drop.snippet} fresh />

Nach dem DROP bleibt in PostgreSQL nur der Primärschlüssel-Index übrig, und SQLite listet für `books` gar keinen Index mehr.

**Dialekt-Hinweis:** PostgreSQL und SQLite indizieren einen Fremdschlüssel nie von selbst; MySQL legt für jeden FOREIGN KEY einen Index an. MySQL schreibt einen Ausdrucks-Index mit einem zusätzlichen Klammerpaar, `((LOWER(email)))`, und DROP INDEX braucht dort die Tabelle: `DROP INDEX books_price_idx ON books`. Jede Datenbank listet Indizes in ihrem eigenen Katalog: `pg_indexes` in PostgreSQL, `sqlite_master` in SQLite, `SHOW INDEX FROM …` in MySQL.

**Fazit:** Primärschlüssel und UNIQUE-Spalten sind schon indiziert; **Fremdschlüssel**, über die du joinst, brauchen meist einen Index, den du selbst anlegst. In einem **zusammengesetzten Index** steht die Spalte, die du mit `=` prüfst, vorn, und der Index liefert die Zeilen dann auch nach der nächsten Spalte sortiert. Eine Funktion oder Rechnung auf einer Spalte versteckt sie vor ihrem Index, es sei denn, du **indizierst den Ausdruck**. Jeder Index bremst das Schreiben und braucht Platz: Leg also die an, die deine Abfragen nutzen, prüfe mit EXPLAIN und entferne die, die du nicht brauchst.
