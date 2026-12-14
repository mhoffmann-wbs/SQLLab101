<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const swapped = 'SELECT country FROM authors EXCEPT SELECT country FROM customers';
	const nulls = 'SELECT city FROM customers INTERSECT SELECT city FROM customers WHERE id > 5';
	const exceptAll = {
		sql: 'SELECT country FROM customers EXCEPT ALL SELECT country FROM authors',
		sqlite: 'SELECT country FROM customers EXCEPT SELECT country FROM authors',
		features: ['setOpAll']
	};
</script>

UNION addiert Ergebnisse. Zwei weitere Mengenoperationen vergleichen sie. Stell dir zwei überlappende Kreise
vor: INTERSECT behält, was in der Überlappung liegt, EXCEPT behält, was nur im ersten Kreis liegt.

## INTERSECT: in beiden

Welche Länder haben Autoren **und** Kunden?

<StepPlayer sql={examples.both} start="setop" />

Germany und UK stehen in beiden Ergebnissen, also bleiben sie. Die Zeilen der zweiten Abfrage werden nur
zum Vergleich benutzt, sie landen nie im Ergebnis. Wie UNION entfernt INTERSECT Duplikate, jedes Land kommt
also einmal vor.

## EXCEPT: im ersten, aber nicht im zweiten

Welche Länder haben Kunden, aber keinen Autor?

<StepPlayer sql={examples.onlyCustomers} start="setop" />

Übrig bleiben Italy und France. Die Reihenfolge zählt. Vertauschst du die beiden Abfragen, stellst du die
umgekehrte Frage, nämlich die Autorenländer ohne Kunden:

<SqlPanel snippet={swapped} />

Das sind Japan, Brazil, USA, Nigeria und Portugal.

## Ganze Zeilen werden verglichen

Bei mehreren Spalten ist eine Zeile nur „in beiden“, wenn **alle** Werte übereinstimmen. Und anders als `=`
behandelt eine Mengenoperation zwei NULL als gleichen Wert, eine NULL-Zeile passt also zu einer NULL-Zeile:

<SqlPanel snippet={nulls} />

Berlin, Manchester und Munich stehen in beiden Listen, und das NULL auch: die Kunden ohne Stadt.

Dieselben Fragen kannst du mit IN, NOT IN oder EXISTS aus Kapitel 8 schreiben. INTERSECT und EXCEPT sind oft
kürzer, wenn du ganze Zeilen vergleichst, und EXCEPT hat keine NOT-IN-Falle mit NULL.

<TryThis>

- Welche Kunden (ids) haben eine versandte und eine stornierte Bestellung? Nimm INTERSECT auf `orders.customer_id` mit zwei WHEREs.
- Welche Kunden haben bestellt, aber nie eine stornierte Bestellung gehabt? Nimm EXCEPT.
- Welche Bücher (ids) sind auf Lager, wurden aber nie bestellt? Vergleiche `books.id` mit `order_items.book_id`.
- Schreibe das erste Beispiel, die Kundenländer ohne Autor, mit NOT IN statt EXCEPT. Liefern beide dieselben Zeilen?

</TryThis>

**Dialekt-Hinweis:** Ohne ALL werden Duplikate entfernt. Mit ALL zählen sie: Jede Zeile der zweiten Abfrage
hebt eine passende Zeile der ersten auf. PostgreSQL und MySQL (ab 8.0.31) kennen INTERSECT ALL und EXCEPT
ALL. SQLite hat nur UNION ALL, darum lässt seine Version ALL weg. In PostgreSQL liefert diese Abfrage 7
Zeilen: Germany hat 5 Kunden minus 2 Autoren, bleiben 3, UK 3 minus 1, bleiben 2, dazu Italy und France.

<SqlPanel snippet={exceptAll} />

**Zum Mitnehmen:** INTERSECT behält die Zeilen, die beide Ergebnisse teilen, EXCEPT die Zeilen des ersten
Ergebnisses, die das zweite nicht hat, die Reihenfolge zählt also. Ganze Zeilen werden verglichen, NULL
gilt als gleich, und ALL schaltet das Zählen von Duplikaten ein, wo der Dialekt es kann.
