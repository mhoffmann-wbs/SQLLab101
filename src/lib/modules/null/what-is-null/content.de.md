<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	import TruthTable3 from './TruthTable3.svelte';
</script>

Manche Zellen im Buchladen sind leer. Bei zwei Kunden ist keine Stadt eingetragen, bei einer Kundin keine
E-Mail, und „The Weather Book“ hat noch keinen Preis. In einer leeren Zelle steht **NULL**. NULL ist
nicht 0 und kein leerer Text. Es bedeutet **„unbekannt“**: In der echten Welt gibt es einen Wert, aber
die Datenbank kennt ihn nicht.

Das klingt harmlos, bis du vergleichst. Welche Kundschaft wohnt **nicht** in Berlin?

<StepPlayer sql={examples.notBerlin} start="where" />

Es gibt 10 Kunden und Kundinnen, 2 davon wohnen in Berlin, trotzdem kommen nur 6 Zeilen heraus. Sieh dir
die Spalte **Bedingung** bei Lucas Martin und Jonas Weber an. Ihre Stadt ist NULL, also kann die
Datenbank nicht sagen, ob es Berlin ist. `NULL <> 'Berlin'` ist weder TRUE noch FALSE, sondern **NULL**.
WHERE behält nur TRUE, deshalb fliegen beide Zeilen raus.

## Eine Zeile, die nie auftaucht

Hier sind die Bücher, die mehr als 15 kosten:

<StepPlayer sql={examples.pricey} start="where" />

Und hier das Gegenteil, mit NOT davor:

<StepPlayer sql={examples.notPricey} start="where" />

7 Bücher plus 8 Bücher sind 15, aber der Laden verkauft 16. „The Weather Book“ steht in keiner der
beiden Listen. Sein Preis ist unbekannt, also ist `price > 15` NULL, und NOT NULL ist immer noch NULL:
Wenn du nicht weißt, ob etwas wahr ist, weißt du auch nicht, ob es falsch ist.

## Drei Antworten statt zwei

Mit NULL hat jede Bedingung drei mögliche Antworten: TRUE, FALSE und NULL. AND und OR funktionieren
weiter, brauchen aber eine Regel für NULL. Wähle Werte für A und B:

<TruthTable3 />

So kannst du die Tabelle lesen: NULL könnte TRUE oder FALSE sein. `NULL OR TRUE` ist in beiden Fällen
TRUE, also sagt SQL TRUE. `NULL AND TRUE` hängt vom unbekannten Wert ab, also bleibt es NULL.
`NULL AND FALSE` ist in beiden Fällen FALSE.

## Die Falle `= NULL`

Wer hat keine E-Mail? Der naheliegende Versuch:

<StepPlayer sql={examples.equalsNull} start="where" />

Gar keine Zeilen, aber auch kein Fehler. `email = NULL` fragt: „Ist diese E-Mail gleich einem
unbekannten Wert?“ Die Antwort ist für jede Zeile unbekannt, sogar bei Sofia Rossi, deren E-Mail
wirklich fehlt. Das nächste Modul zeigt den Test, der funktioniert.

<TryThis>

- Ändere im ersten Beispiel `<>` in `=`. Tauchen Lucas Martin und Jonas Weber jetzt auf?
- Ändere bei beiden Preisabfragen `15` in `20` und zähle die Zeilen noch einmal. Fehlt „The Weather Book“ immer noch?
- Finde in der Wahrheitstabelle alle Kombinationen, bei denen A AND B NULL ist. Was haben sie gemeinsam?
- Ersetze `email = NULL` durch `email <> NULL`. Wie viele Zeilen bekommst du?

</TryThis>

Du kannst den Vergleich auf der echten Datenbank ausprobieren:

<SqlPanel snippet={examples.notBerlin} />

**Dialekt-Hinweis:** Hier verhält sich NULL in PostgreSQL, SQLite und MySQL gleich. Alle drei nutzen in
WHERE die dreiwertige Logik. Unterschiede gibt es dabei, wohin NULL beim Sortieren kommt (Kapitel 3),
und bei einigen Funktionen (später in diesem Kapitel).

**Zum Mitnehmen:** NULL heißt „unbekannt“. Jeder Vergleich mit NULL ergibt NULL, und WHERE verwirft NULL
genau wie FALSE. Eine Zeile mit NULL kann also in einer Liste und in ihrem Gegenteil fehlen.
