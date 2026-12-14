<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const all = 'SELECT country FROM authors UNION ALL SELECT country FROM customers';
	const label = "SELECT name, 'author' AS kind FROM authors UNION ALL SELECT name, 'customer' FROM customers";
	const types = {
		sql: 'SELECT name FROM authors UNION SELECT CAST(born_year AS TEXT) FROM authors',
		sqlite: 'SELECT name FROM authors UNION SELECT born_year FROM authors',
		mysql: 'SELECT name FROM authors UNION SELECT born_year FROM authors',
		features: ['unionTypes']
	};
</script>

Ein JOIN legt Tabellen nebeneinander: Das Ergebnis bekommt mehr Spalten. UNION macht das Gegenteil. Es legt
zwei Ergebnisse übereinander, das Ergebnis bekommt also mehr Zeilen. Jedes SELECT läuft zuerst für sich,
danach werden die Zeilen gestapelt.

<StepPlayer sql={examples.countries} start="setop" />

Die Autoren liefern 8 Zeilen, die Kunden 10, also werden 18 Zeilen gestapelt. UNION entfernt danach
Duplikate, genau wie DISTINCT. Germany und UK kommen mehrfach vor, und 9 verschiedene Länder bleiben übrig.

## UNION ALL behält alles

Mit ALL wird nichts entfernt:

<SqlPanel snippet={all} />

Alle 18 Zeilen sind da. UNION ALL ist außerdem schneller, weil die Datenbank keine Zeilen vergleichen muss.
Nimm es, wenn Duplikate unmöglich sind oder du sie haben willst.

## Regeln für die beiden Abfragen

- Beide Abfragen brauchen **gleich viele Spalten**.
- Die Spaltennamen kommen aus der **ersten** Abfrage.
- Spalten werden nach **Position** zugeordnet, nicht nach Namen: die erste mit der ersten, die zweite mit
  der zweiten.

Häufig ist eine Beschriftungsspalte, die zeigt, woher eine Zeile kommt. Die zweite Abfrage braucht keinen
Alias, der Name `kind` kommt aus der ersten:

<SqlPanel snippet={label} />

<TryThis>

- Liste jeden Ort auf, den du hast: `customers.city` UNION `authors.country`. Siehst du das NULL im Ergebnis?
- Gib einer Abfrage zwei Spalten und der anderen eine. Was sagt die Fehlermeldung?
- Baue eine Liste aller Personen in der Datenbank: Autoren, Kunden und Mitarbeitende. Dafür brauchst du drei SELECTs und zwei UNIONs.
- Vertausche die beiden Abfragen des Beschriftungsbeispiels. Welche Spaltennamen bekommst du jetzt?

</TryThis>

**Dialekt-Hinweis:** PostgreSQL will in jeder Spalte dieselbe Art von Wert. Namen (Text) und Geburtsjahre
(Zahlen) zu stapeln scheitert dort mit „UNION types text and integer cannot be matched“, darum wandelt die
PostgreSQL-Version die Jahre in Text um. SQLite und MySQL akzeptieren die Mischung. In beiden Fällen
bekommst du 16 Zeilen: 8 Namen und 7 verschiedene Jahre, dazu ein NULL für den Autor ohne Geburtsjahr.

<SqlPanel snippet={types} />

**Zum Mitnehmen:** UNION stapelt zwei Ergebnisse: gleich viele Spalten, Namen aus der ersten Abfrage,
Zuordnung nach Position. UNION entfernt Duplikate, UNION ALL behält jede Zeile und ist schneller. Später in
diesem Kapitel sortierst und begrenzt du ein kombiniertes Ergebnis.
