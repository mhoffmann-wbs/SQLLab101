<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { errorInside, savepoint, ddl } from './panels.ts';
</script>

Eine Transaktion verspricht alles oder nichts. Aber was, wenn eine ihrer Anweisungen fehlschlägt, zum Beispiel weil sie einen Schlüssel verletzt? Hier fügt jemand Bread and Time (Buch 7) zu Bestellung 18 hinzu und nimmt ein Exemplar aus dem Bestand. Bestellung 18 enthält Buch 7 schon, also verletzt die zweite Anweisung den Primärschlüssel von `order_items`. Geh es Schritt für Schritt durch und schalte oben zwischen PostgreSQL und SQLite um:

<Lesson />

Die Dialekte sind uneinig. **PostgreSQL** behandelt eine fehlgeschlagene Anweisung als fehlgeschlagene Transaktion: Es lehnt alles Weitere ab („current transaction is aborted“), und das COMMIT am Ende rollt nur zurück. Nichts wird gespeichert, nicht einmal das UPDATE, das funktioniert hat. **SQLite** und **MySQL** machen nur die fehlgeschlagene Anweisung rückgängig und lassen die Transaktion offen: Das UPDATE bleibt, und COMMIT speichert es. Probiere es selbst in beiden Dialekten aus:

<SqlPanel snippet={errorInside.snippet} fresh continueOnError />

Keiner der Wege ist falsch; sie legen die Entscheidung an verschiedene Stellen. PostgreSQL entscheidet für dich: Eine Transaktion mit einem Fehler wird nie gespeichert. In SQLite und MySQL entscheidest _du_: Prüfe auf Fehler und beende mit ROLLBACK, wenn der Rest ohne den fehlgeschlagenen Teil nicht gespeichert werden soll. Ein Programm, das mit der Datenbank spricht, macht genau das: Es schickt ROLLBACK, sobald eine Anweisung innerhalb einer Transaktion fehlschlägt.

## Sicherungspunkte: einen Teil einer Transaktion rückgängig machen

Manchmal willst du behalten, was funktioniert hat, und etwas anderes versuchen. Ein **Sicherungspunkt** (savepoint) markiert eine Stelle innerhalb einer Transaktion. **ROLLBACK TO SAVEPOINT** macht alles nach der Markierung rückgängig und lässt die Transaktion offen, mit allem, was davor war. In PostgreSQL hebt es auch den Fehlerzustand auf. Hier wird die doppelte Position ersetzt: Stattdessen kommt ein zweites Exemplar in die vorhandene Position:

<SqlPanel snippet={savepoint.snippet} fresh continueOnError />

In beiden Dialekten gleich: Das INSERT schlägt fehl, `ROLLBACK TO SAVEPOINT before_item` geht zur Markierung zurück (die Engines melden es als ROLLBACK), das UPDATE setzt die Menge auf 2, und COMMIT speichert die Bestandsänderung und die neue Menge zusammen. Das UPDATE des Bestands vor dem Sicherungspunkt ging nie verloren.

## CREATE TABLE innerhalb einer Transaktion

Transaktionen sind nicht nur für das Ändern von Zeilen da. In PostgreSQL und SQLite gehört auch das Anlegen oder Löschen einer Tabelle zur Transaktion:

<SqlPanel snippet={ddl.snippet} fresh continueOnError />

Nach dem ROLLBACK gibt es `gift_cards` nicht: Die Tabelle und ihre Zeile sind zusammen weg. Das ist praktisch, wenn du die Struktur einer Datenbank in mehreren Schritten änderst: Schlägt ein Schritt fehl, stellt ROLLBACK alles wieder her.

<TryThis>

- Füge im ersten Panel in PostgreSQL direkt nach dem fehlschlagenden INSERT `ROLLBACK;` ein und danach `BEGIN;`. Jetzt funktioniert das SELECT wieder. Welchen Bestand zeigt es?
- Entferne im Sicherungspunkt-Panel die Zeile `ROLLBACK TO SAVEPOINT before_item;` und führe es in PostgreSQL und in SQLite aus. Was passiert mit dem UPDATE der Menge?
- Gib einen Sicherungspunkt, den du nicht mehr brauchst, mit `RELEASE SAVEPOINT before_item;` frei. Füge es nach dem UPDATE der Menge ein. Ändert sich etwas?

</TryThis>

**Dialekt-Hinweis:** Nach einem Fehler innerhalb einer Transaktion akzeptiert PostgreSQL nur noch ROLLBACK (oder ROLLBACK TO SAVEPOINT); SQLite und MySQL machen nur die fehlgeschlagene Anweisung rückgängig. Sicherungspunkte funktionieren in allen dreien gleich. In PostgreSQL braucht ein SAVEPOINT eine offene Transaktion; in SQLite startet ein SAVEPOINT außerhalb einer Transaktion eine. MySQL kann CREATE, ALTER und DROP nicht zurückrollen: Jedes davon speichert zuerst die offene Transaktion, also würde `gift_cards` in MySQL nach dem ROLLBACK noch existieren. (MySQL kann hier nicht laufen; seine Panels laufen auf PostgreSQL, deshalb siehst du das Verhalten von PostgreSQL.) Bei einem COMMIT ohne Transaktion warnt PostgreSQL nur, SQLite lehnt es mit einem Fehler ab.

**Fazit:** Schlägt eine Anweisung innerhalb einer Transaktion fehl, lässt **PostgreSQL** die ganze Transaktion fehlschlagen (nur ROLLBACK hilft), während **SQLite** und **MySQL** nur diese Anweisung rückgängig machen und dich entscheiden lassen. **SAVEPOINT** markiert eine Stelle innerhalb einer Transaktion, und **ROLLBACK TO SAVEPOINT** macht nur das rückgängig, was danach kam. In PostgreSQL und SQLite lässt sich sogar CREATE TABLE zurückrollen; in MySQL nicht.
