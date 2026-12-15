<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { autocommit, placeOrder, rollback } from './panels.ts';
</script>

Manche Änderungen brauchen mehr als eine Anweisung. Wenn ein Kunde ein Buch kauft, braucht der Shop eine neue Zeile in `orders`, eine Zeile in `order_items` und ein Exemplar weniger in `books`. Diese drei gehören zusammen: Eine Bestellung ohne Bestellposition oder ein Exemplar, das ohne Bestellung aus dem Bestand verschwindet, sind falsche Daten. Schau jetzt, was passiert, wenn die zweite Anweisung fehlschlägt. Bestellung 19 gibt es noch nicht, also lehnt der Fremdschlüssel die Position ab:

<SqlPanel snippet={autocommit.snippet} fresh continueOnError />

Die Position wurde abgelehnt, aber das erste UPDATE ist trotzdem gespeichert: Der Bestand ist von 2 auf 1 gesunken, für ein Exemplar, das niemand gekauft hat. Ohne weitere Anweisung behandelt die Datenbank jede Anweisung für sich und speichert sie in dem Moment, in dem sie gelingt. Das heißt **Autocommit**. (Dieses Panel läuft wie psql und die sqlite3-Shell nach einem Fehler weiter, damit du das Ergebnis jeder Anweisung siehst.)

## Eine Transaktion: alles oder nichts

Eine **Transaktion** fasst Anweisungen zu einer Einheit zusammen. **BEGIN** startet sie, **COMMIT** speichert alle ihre Änderungen auf einmal, und **ROLLBACK** verwirft sie alle. Dazwischen existieren die Änderungen nur für dich: Niemand sonst sieht sie vor dem COMMIT. Geh eine Bestellung Schritt für Schritt durch und wähle, wie sie endet:

<Lesson />

Bis zum COMMIT unterscheiden sich die beiden Spalten: Du siehst schon die neue Bestellung und ein Exemplar weniger im Bestand, alle anderen sehen noch die alten Daten. Erst COMMIT macht alle drei Änderungen gemeinsam sichtbar. Es gibt keinen Moment, in dem jemand die Bestellung ohne ihre Position sieht. ROLLBACK hinterlässt gar keine Spur. Bricht die Verbindung ab oder stürzt der Server vor dem COMMIT ab, rollt die Datenbank die Transaktion selbst zurück. Das ist die Garantie: **alles oder nichts** (im Lehrbuch: _Atomarität_, das A in ACID). Hier ist die ganze Bestellung als eine Transaktion:

<SqlPanel snippet={placeOrder.snippet} fresh continueOnError />

Die letzte Abfrage verbindet die drei Tabellen: Bestellung 19 ist da, mit ihrer Position und dem niedrigeren Bestand. ROLLBACK ist der Rückgängig-Knopf. Es macht sogar ein DELETE ohne WHERE rückgängig:

<SqlPanel snippet={rollback.snippet} fresh continueOnError />

Innerhalb der Transaktion ist die Tabelle leer (0 Positionen). Nach dem ROLLBACK sind alle 26 Positionen wieder da. Eine gute Gewohnheit vor einer riskanten Änderung: BEGIN, die Änderung ausführen, das Ergebnis mit einem SELECT prüfen und erst dann zwischen COMMIT und ROLLBACK entscheiden.

<TryThis>

- Ersetze im Bestell-Panel COMMIT durch ROLLBACK. Was liefert die letzte Abfrage jetzt?
- Entferne die Zeile BEGIN aus dem Bestell-Panel und ändere die Bestell-ID im zweiten INSERT auf 20. Welche Anweisungen werden gespeichert, und welche schlägt fehl?
- Halte in der Lektion nach dem UPDATE an und vergleiche die beiden Spalten. Welche Tabellen unterscheiden sich?

</TryThis>

**Dialekt-Hinweis:** Alle drei Dialekte nutzen Autocommit, bis du eine Transaktion startest. PostgreSQL und SQLite starten sie mit `BEGIN`, MySQL meist mit `START TRANSACTION` (BEGIN versteht es auch; stell oben den Dialekt um, dann siehst du, wie sich die Panels ändern). `COMMIT` und `ROLLBACK` sind überall gleich. In MySQL speichern CREATE, ALTER und DROP eine offene Transaktion von selbst, mehr dazu im nächsten Modul.

**Fazit:** Ohne Transaktion wird jede Anweisung für sich gespeichert (**Autocommit**), ein Fehler mittendrin hinterlässt also eine halbe Änderung. **BEGIN** startet eine Transaktion; ihre Änderungen bleiben privat, bis **COMMIT** sie alle auf einmal speichert, und **ROLLBACK** verwirft sie alle. Fasse jede Gruppe von Anweisungen, die nur zusammen Sinn ergibt, in einer Transaktion zusammen.
