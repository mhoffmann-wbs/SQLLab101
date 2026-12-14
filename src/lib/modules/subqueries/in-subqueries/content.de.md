<script>
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';
	import examples from './examples.ts';
	const notOrdered = 'SELECT name FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)';
	const trap = 'SELECT name FROM employees WHERE id NOT IN (SELECT manager_id FROM employees)';
	const fixed = 'SELECT name FROM employees WHERE id NOT IN (SELECT manager_id FROM employees WHERE manager_id IS NOT NULL)';
	const limited = {
		sql: 'SELECT title FROM books WHERE id IN (SELECT book_id FROM order_items ORDER BY quantity DESC, order_id, book_id LIMIT 3)',
		mysql: 'SELECT title FROM books WHERE id IN (SELECT book_id FROM (SELECT book_id FROM order_items ORDER BY quantity DESC, order_id, book_id LIMIT 3) AS t)',
		features: ['inSubqueryLimit']
	};
</script>

Aus Kapitel 3 kennst du `IN (1, 3)`. Statt die Liste selbst zu tippen, lass sie von einer Unterabfrage
erzeugen. Eine Unterabfrage nach IN darf eine ganze Spalte von Werten liefern, nicht nur einen.

<StepPlayer sql={examples.ordered} start="subquery" />

Die Unterabfrage liefert die `customer_id` jeder Bestellung: 18 Werte, mit Wiederholungen, weil manche
Kunden mehrmals bestellt haben. Für IN spielt das keine Rolle, es fragt nur: „Steht die id irgendwo in der
Liste?“ 8 Kunden bleiben übrig.

## NOT IN: Wer hat nie bestellt?

Setzt du NOT davor, bekommst du das Gegenteil, nämlich die Kunden, die nicht in der Liste stehen:

<SqlPanel snippet={notOrdered} />

Oliver Smith und Jonas Weber haben noch nie bestellt.

## Die NOT-IN-Falle mit NULL

Jetzt die Mitarbeitenden, die niemanden leiten, deren id also nie als `manager_id` vorkommt:

<SqlPanel snippet={trap} />

Du bekommst überhaupt keine Zeilen, obwohl manche eindeutig niemanden leiten. Der Grund ist die Chefin: Ihre
`manager_id` ist NULL, also enthält die Liste ein NULL. `x NOT IN (2, 1, NULL, …)` heißt „x ist nicht 2, und
nicht 1, und nicht NULL, …“, und der Vergleich mit NULL ist nie TRUE. Die ganze Bedingung wird deshalb
FALSE oder NULL, nie TRUE (die dreiwertige Logik aus Kapitel 4). Jede Zeile wird entfernt.

Die Lösung: Halte NULL aus der Liste heraus.

<SqlPanel snippet={fixed} />

Jetzt bekommst du Aylin Demir, Marco Ricci, Ben Ortiz und Paula Kim. Wann immer eine NOT-IN-Unterabfrage ein
NULL liefern könnte, filtere es so heraus. `NOT EXISTS`, das nächste Modul, ist die sichere Alternative.

<TryThis>

- Welche Bücher wurden mindestens einmal bestellt? Nimm die Spalte `book_id` von `order_items`.
- Welche Bücher wurden nie bestellt?
- Welche Autoren haben ein Buch in der Kategorie Fiction geschrieben? Verschachtle es: Die innere Unterabfrage findet die Kategorie-id mit `category_id IN (SELECT id FROM categories WHERE name = 'Fiction')`.
- Füge in der Unterabfrage des ersten Beispiels DISTINCT hinzu. Was liefert die Unterabfrage jetzt, und ändert sich das Ergebnis?

</TryThis>

**Dialekt-Hinweis:** IN mit Unterabfrage funktioniert in allen drei Dialekten gleich. Eine Ausnahme: MySQL
lehnt LIMIT in einer Unterabfrage nach IN ab. Packst du sie in eine abgeleitete Tabelle (eine
Unterabfrage in FROM, kommt später in diesem Kapitel), geht es. Diese Abfrage findet die drei
Bestellpositionen mit den größten Mengen und zeigt ihre Bücher:

<SqlPanel snippet={limited} />

**Zum Mitnehmen:** `IN (SELECT …)` lässt eine Unterabfrage die Liste erzeugen, Wiederholungen darin stören
nicht. `NOT IN` findet, was fehlt, aber ein einziges NULL in der Liste lässt es nichts mehr liefern. Filtere
NULLs mit `IS NOT NULL` heraus oder nimm `NOT EXISTS`.
