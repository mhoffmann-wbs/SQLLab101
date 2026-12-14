<script>
	import Lesson from './Lesson.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';

	const storedType = {
		sql: 'SELECT title, price, pg_typeof(price) AS type FROM books LIMIT 4',
		sqlite: 'SELECT title, price, typeof(price) AS type FROM books LIMIT 4',
		mysql:
			"SELECT column_name, data_type, numeric_precision, numeric_scale FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'books' AND column_name = 'price'"
	};
	const columnTypes = {
		sql: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'books' ORDER BY ordinal_position",
		sqlite: "SELECT name AS column_name, type AS data_type FROM pragma_table_info('books')",
		mysql:
			"SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'books' ORDER BY ordinal_position"
	};
	const compare = "SELECT '10' < '9' AS as_text, 10 < 9 AS as_number";
</script>

Jede Spalte hat einen **Datentyp**. Er ist ein Versprechen darüber, was die Spalte aufnehmen kann: ganze Zahlen,
Dezimalzahlen, Text, Datumswerte oder Wahrheitswerte. Der Typ entscheidet auch, was du mit einem Wert tun kannst.
Zwei Zahlen kannst du addieren, zwei Namen nicht. Daten kannst du nach der Zeit sortieren, aber den Durchschnitt
eines Titels gibt es nicht.

Die wichtigsten Typen, die dir begegnen:

| Art           | Was sie enthält              | Beispiel im Buchladen                        |
| ------------- | ---------------------------- | -------------------------------------------- |
| Ganze Zahlen  | `INTEGER`                    | `stock`, `published_year`                    |
| Dezimalzahlen | `NUMERIC(10, 2)` / `DECIMAL` | `price` (10 Stellen, davon 2 nach dem Komma) |
| Text          | `TEXT` (`VARCHAR` in MySQL)  | `title`, `city`                              |
| Datum         | `DATE`                       | `joined_on`, `ordered_on`                    |
| Wahr / falsch | `BOOLEAN`                    | noch keine Spalte, siehe Dialekt-Hinweise    |

Die Typen legst du fest, wenn du eine Tabelle anlegst. Hier siehst du die echte `CREATE TABLE`-Anweisung einer
Buchladen-Tabelle. Lies sie Zeile für Zeile: Zuerst kommt der Spaltenname, dann ihr Typ.

<Lesson />

Frag die Datenbank, was sie über die Spalten von `books` weiß:

<SqlPanel snippet={columnTypes} />

Der Typ ändert, wie sich Werte verhalten. Text wird Zeichen für Zeichen verglichen, wie in einem Wörterbuch.
Deshalb steht der Text `'10'` vor `'9'`: Das Zeichen `1` kommt vor `9`. Als Zahlen ist 10 natürlich größer als 9:

<SqlPanel snippet={compare} />

Darum speicherst du einen Preis in einer Zahlenspalte und nicht in einer Textspalte: Nur dann tun Sortierungen
(`ORDER BY price`) und Filter wie `price < 15` das, was du meinst. Dasselbe gilt für Datumswerte in einer
`DATE`-Spalte, die in Kalenderreihenfolge sortiert werden.

<TryThis>

- Welchen Typ würdest du für eine Telefonnummer wählen: Zahl oder Text? Was ginge bei einer Zahl schief (denke an
  eine führende Null oder ein `+`)?
- Welche Spalten von `books` sind ganze Zahlen, welche Text? Braucht `published_year` einen Datumstyp?
- Führe `SELECT title, price FROM books ORDER BY price` aus und sieh nach, wo „The Weather Book“ landet. Ein
  fehlender Wert (NULL) hat keinen eigenen Typ; er kann in einer Spalte jedes Typs stehen.
- Wechsle oben auf der Seite den Dialekt und achte auf die Typnamen in der `CREATE TABLE`-Anweisung. Welche
  ändern sich?

</TryThis>

Die Typen sind überall dieselbe Idee, aber die Datenbanken nehmen es unterschiedlich genau. Frag die Datenbank,
was sie für `price` tatsächlich gespeichert hat:

<SqlPanel snippet={storedType} />

**Dialekt-Hinweise:**

- **Dezimalzahlen werden unterschiedlich ausgegeben.** PostgreSQL gibt `NUMERIC(10, 2)` immer mit zwei
  Nachkommastellen aus: `14.90` und `18.00`. SQLite gibt `14.9` und `18` aus. Der Wert ist derselbe, nur die
  Darstellung unterscheidet sich.
- **SQLite typisiert flexibel.** Ein Spaltentyp ist in SQLite nur ein Hinweis (eine „Type Affinity“), keine
  strenge Regel. Jeder Wert trägt seinen eigenen Typ. In der Spalte `price` meldet `typeof(price)` für 14.9 den
  Typ `real`, für 18 aber `integer`, denn SQLite speichert eine ganze Zahl wie 18.00 als Integer. SQLite würde
  sogar den Text `'hello'` in einer `INTEGER`-Spalte akzeptieren, während PostgreSQL ihn mit einem Fehler wie
  `invalid input syntax for type integer` ablehnt.
- **SQLite hat keinen Datumstyp.** Eine `DATE`-Spalte enthält gewöhnlichen Text wie `'2022-03-14'`;
  `typeof(joined_on)` liefert `text`, während `pg_typeof(joined_on)` in PostgreSQL `date` liefert. ISO-Daten in
  der Schreibweise Jahr-Monat-Tag sortieren auch als Text richtig.
- **SQLite und MySQL haben keinen echten Wahrheitswert.** `TRUE` und `FALSE` werden als `1` und `0` gespeichert
  und ausgegeben. Nur PostgreSQL hat einen Typ `boolean` und gibt `true` und `false` aus. Im Vergleich oben
  siehst du das.

**Fazit:** Jede Spalte hat einen Typ, und der Typ bestimmt, was du speichern kannst, wie Werte verglichen und
sortiert werden und wie sie erscheinen; PostgreSQL setzt ihn streng durch, SQLite behandelt ihn als Hinweis.
