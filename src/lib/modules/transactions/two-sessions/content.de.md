<script>
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import Lesson from './Lesson.svelte';
	import { atomic, forUpdate } from './panels.ts';
</script>

Die Datenbank eines Shops wird nie nur von einer Person benutzt. Die Website, das Lager und das Backoffice haben jeweils eine eigene Verbindung, eine **Sitzung** (session), und alle arbeiten gleichzeitig. Transaktionen sorgen dafür, dass sie sich nicht gegenseitig in die Quere kommen: Jede Sitzung sieht die Daten so, als wäre sie allein, soweit das möglich ist. Diese Eigenschaft heißt **Isolation** (das I in ACID). Die Panels auf dieser Seite haben jeweils nur eine Sitzung, deshalb spielt die Lektion unten zwei Sitzungen, A und B, Schritt für Schritt durch. Wähle ein Szenario und geh es durch:

<Lesson />

**Noch nicht gespeichert:** Solange die Transaktion von A offen ist, sieht B weiter den alten Bestand. B sieht die Änderung von A erst nach dem COMMIT. Kein Dialekt zeigt einer Sitzung die nicht gespeicherten Änderungen einer anderen. Hätte A stattdessen zurückgerollt, hätte B nie etwas davon gemerkt.

**Lesen, dann schreiben:** Beide Sitzungen lesen einen Bestand von 2, beide beschließen, 2 − 1 = 1 zu schreiben. In PostgreSQL und MySQL sperrt das UPDATE von A die Zeile, also wartet das UPDATE von B, bis A gespeichert hat. Dann läuft es trotzdem und schreibt noch einmal 1. Zwei Exemplare sind weg, der Bestand sagt 1: Das Update von B hat das von A überschrieben. Das ist das **verlorene Update**, und BEGIN und COMMIT verhindern es nicht. SQLite ist strenger: Es lässt nur eine Sitzung gleichzeitig schreiben, also schlägt das UPDATE von B mit _database is locked_ fehl, und B muss zurückrollen und von vorn beginnen.

**Die Datenbank rechnen lassen:** Schreibt jede Sitzung `stock = stock - 1` statt einer Zahl, die sie vorher berechnet hat, rechnet die Datenbank im Moment der Änderung. B wartet auf die Sperre von A und zieht dann 1 von dem Wert ab, den A gespeichert hat: Der Bestand endet bei 0, wie es sein soll. Die Regel: **Ändere einen Wert relativ zu dem, was gespeichert ist, in einer Anweisung**, statt ihn erst zu lesen und dann eine Zahl zurückzuschreiben. Eine Bedingung in derselben Anweisung verhindert sogar, dass der Bestand unter null fällt:

<SqlPanel snippet={atomic.snippet} fresh continueOnError />

Die ersten beiden Verkäufe ändern je eine Zeile. Der dritte ändert keine: Es ist kein Exemplar mehr da, und „0 Zeilen geändert“ sagt dem Shop, dass er „ausverkauft“ melden soll. Musst du wirklich erst lesen und danach entscheiden, sperre die Zeile beim Lesen. `SELECT … FOR UPDATE` in PostgreSQL und MySQL sorgt dafür, dass jede andere Sitzung, die die Zeile ändern will, wartet, bis du gespeichert hast:

<SqlPanel snippet={forUpdate.snippet} fresh continueOnError />

In SQLite beginnt dasselbe Panel mit `BEGIN IMMEDIATE`, das die Schreibsperre für die ganze Datenbank vor dem ersten Lesen setzt.

<TryThis>

- Wechsle in der Lektion im Szenario „Lesen, dann schreiben“ zwischen PostgreSQL und SQLite. Bei welchem Schritt trennen sich die beiden Dialekte?
- Führe das erste Panel oben aus und ändere dann `stock > 0` in `stock > 1`. Wie viele Verkäufe gehen jetzt durch, und wie hoch ist der Bestand am Ende?
- Was würde B im Szenario „Noch nicht gespeichert“ nach dem letzten Schritt sehen, wenn A mit ROLLBACK geendet hätte?

</TryThis>

**Dialekt-Hinweis:** PostgreSQL nutzt standardmäßig die Isolationsstufe **READ COMMITTED**: Jede Anweisung sieht, was vor ihrem Start gespeichert war. MySQL (InnoDB) nutzt standardmäßig **REPEATABLE READ**: Eine Transaktion sieht die Daten weiter so, wie sie bei ihrem ersten Lesen waren, auch wenn andere inzwischen speichern. Ein UPDATE arbeitet aber immer auf der neuesten gespeicherten Zeile, deshalb tritt das verlorene Update in beiden auf. Eine strengere Stufe kannst du mit `BEGIN ISOLATION LEVEL SERIALIZABLE` (PostgreSQL) oder `SET TRANSACTION ISOLATION LEVEL SERIALIZABLE` (MySQL) anfordern; dann lehnt die Datenbank eine Transaktion ab, die ein Update verlieren würde, und du wiederholst sie. SQLite isoliert immer vollständig, weil nur eine Sitzung gleichzeitig schreibt; es hat kein FOR UPDATE.

**Fazit:** Sitzungen sehen die nicht gespeicherten Änderungen der anderen nicht (**Isolation**). Eine Sitzung, die eine Zeile ändern will, die eine andere geändert hat, **wartet**, bis diese Transaktion endet (PostgreSQL, MySQL), oder SQLite lehnt es ab, weil schon eine Sitzung schreibt. Einen Wert zu lesen und eine daraus berechnete Zahl zurückzuschreiben kann ein **Update verlieren**: Lass die Datenbank rechnen (`SET stock = stock - 1`) oder sperre die Zeile vorher mit **SELECT … FOR UPDATE**.
