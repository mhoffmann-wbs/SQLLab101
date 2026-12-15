// Chapter 14 missions: indexes. A goal about an index checks the database's own list of indexes
// (PostgreSQL: pg_indexes, SQLite: sqlite_master and pragma_index_info), per dialect. Each check
// returns `> 0`, so extra indexes and any index name are fine; only the columns and their order count.
import type { Mission } from './types.ts';

/** PostgreSQL: some index on `table` whose definition contains `columns` (e.g. `(customer_id`). */
const pgIndex = (table: string, columns: string) =>
	`(SELECT COUNT(*) FROM pg_indexes
    WHERE tablename = '${table}' AND indexdef LIKE '%${columns}%') > 0`;

/** SQLite: some index on `table` whose leading columns are `columns`, in that order. */
const sqliteIndex = (table: string, columns: string[]) =>
	`(SELECT COUNT(*) FROM sqlite_master m
    WHERE m.type = 'index' AND m.tbl_name = '${table}'${columns
			.map(
				(c, i) => `
      AND (SELECT name FROM pragma_index_info(m.name) WHERE seqno = ${i}) = '${c}'`
			)
			.join('')}) > 0`;

const orderHistory: Mission = {
	id: 'indexes-order-history',
	chapter: 'indexes',
	title: { en: 'Order history', de: 'Bestellverlauf' },
	story: {
		en: `The shop’s account page shows every customer their own orders, and the stock page shows in which orders a book was sold. With 18 orders that is instant. The shop expects a million.

Both pages look rows up by a foreign key, and neither \`orders.customer_id\` nor \`order_items.book_id\` has an index. Write the order history query, then give both lookups an index.`,
		de: `Die Kontoseite des Ladens zeigt allen Kundinnen und Kunden ihre eigenen Bestellungen, und die Lagerseite zeigt, in welchen Bestellungen ein Buch verkauft wurde. Bei 18 Bestellungen geht das sofort. Der Laden rechnet mit einer Million.

Beide Seiten suchen Zeilen über einen Fremdschlüssel, und weder \`orders.customer_id\` noch \`order_items.book_id\` hat einen Index. Schreib die Abfrage für den Bestellverlauf und gib dann beiden Suchen einen Index.`
	},
	goals: [
		{
			id: 'history',
			label: {
				en: 'Show the orders of customer 7: `id`, `ordered_on` and `status`, oldest first',
				de: 'Zeig die Bestellungen von Kundin 7: `id`, `ordered_on` und `status`, die älteste zuerst'
			},
			query: 'SELECT id, ordered_on, status FROM orders WHERE customer_id = 7 ORDER BY ordered_on'
		},
		{
			id: 'customer-index',
			label: {
				en: 'Create an index on `orders` whose first column is `customer_id`',
				de: 'Leg einen Index auf `orders` an, dessen erste Spalte `customer_id` ist'
			},
			query: {
				sql: `SELECT ${pgIndex('orders', '(customer_id')} AS customer_index`,
				sqlite: `SELECT ${sqliteIndex('orders', ['customer_id'])} AS customer_index`
			},
			change: 'CREATE INDEX orders_customer_idx ON orders (customer_id)'
		},
		{
			id: 'book-index',
			label: {
				en: 'Create an index on `order_items` whose first column is `book_id`',
				de: 'Leg einen Index auf `order_items` an, dessen erste Spalte `book_id` ist'
			},
			query: {
				sql: `SELECT ${pgIndex('order_items', '(book_id')} AS book_index`,
				sqlite: `SELECT ${sqliteIndex('order_items', ['book_id'])} AS book_index`
			},
			change: 'CREATE INDEX order_items_book_idx ON order_items (book_id)'
		}
	],
	hints: [
		{
			en: 'The history is a plain filter on the foreign key: `WHERE customer_id = 7`, then `ORDER BY ordered_on`.',
			de: 'Der Verlauf ist ein einfacher Filter auf den Fremdschlüssel: `WHERE customer_id = 7`, dann `ORDER BY ordered_on`.'
		},
		{
			en: 'An index gets a name, a table and its columns: `CREATE INDEX orders_customer_idx ON orders (customer_id)`.',
			de: 'Ein Index bekommt einen Namen, eine Tabelle und seine Spalten: `CREATE INDEX orders_customer_idx ON orders (customer_id)`.'
		},
		{
			en: '`order_items` already has an index, for its primary key `(order_id, book_id)`. It is sorted by `order_id` first, so it can’t find the rows of one book. That needs an index that starts with `book_id`.',
			de: '`order_items` hat schon einen Index, für den Primärschlüssel `(order_id, book_id)`. Er ist zuerst nach `order_id` sortiert und findet deshalb die Zeilen eines Buchs nicht. Dafür braucht es einen Index, der mit `book_id` beginnt.'
		},
		{
			en: 'Check your work with EXPLAIN in front of a lookup, e.g. `EXPLAIN SELECT * FROM order_items WHERE book_id = 3`. In PostgreSQL, run `SET enable_seqscan = off` first: on 30 rows it would rather read the whole table.',
			de: 'Prüf deine Arbeit mit EXPLAIN vor einer Suche, z. B. `EXPLAIN SELECT * FROM order_items WHERE book_id = 3`. In PostgreSQL führ zuerst `SET enable_seqscan = off` aus: Bei 30 Zeilen liest es sonst lieber die ganze Tabelle.'
		}
	],
	success: {
		en: 'Both foreign keys have an index now. The query didn’t change at all: the database picks the index on its own, and with a million orders the account page still finds a customer’s orders in a few steps.',
		de: 'Beide Fremdschlüssel haben jetzt einen Index. Die Abfrage hat sich dabei gar nicht geändert: Die Datenbank wählt den Index selbst, und auch bei einer Million Bestellungen findet die Kontoseite die Bestellungen einer Person in wenigen Schritten.'
	},
	start: 'SELECT id, customer_id, ordered_on, status FROM orders;'
};

const backOffice: Mission = {
	id: 'indexes-back-office',
	chapter: 'indexes',
	title: { en: 'Back office', de: 'Hinterzimmer' },
	story: {
		en: `Two screens in the back office run all day. The packing screen lists the pending orders, oldest first, so nobody waits too long. The help desk looks customers up by the email they type into the phone, and people type \`Mia.W@Example.com\` as often as \`mia.w@example.com\`.

Write both queries, and then build the index each one needs. Watch out: the unique index on \`email\` that already exists doesn’t help a query that compares \`LOWER(email)\`.`,
		de: `Zwei Bildschirme im Hinterzimmer laufen den ganzen Tag. Der Packbildschirm zeigt die offenen Bestellungen, die älteste zuerst, damit niemand zu lange wartet. Der Kundendienst sucht Kundinnen und Kunden über die E-Mail, die sie am Telefon angeben, und die Leute schreiben \`Mia.W@Example.com\` genauso oft wie \`mia.w@example.com\`.

Schreib beide Abfragen und bau dann den Index, den jede braucht. Pass auf: Der eindeutige Index auf \`email\`, den es schon gibt, hilft keiner Abfrage, die \`LOWER(email)\` vergleicht.`
	},
	goals: [
		{
			id: 'pending',
			label: {
				en: 'List the orders with status `pending`: `id` and `ordered_on`, oldest first',
				de: 'Zeig die Bestellungen mit dem Status `pending`: `id` und `ordered_on`, die älteste zuerst'
			},
			query: "SELECT id, ordered_on FROM orders WHERE status = 'pending' ORDER BY ordered_on"
		},
		{
			id: 'pending-index',
			label: {
				en: 'Create one index on `orders` that both finds the pending orders and keeps them sorted by date: its columns are `status`, then `ordered_on`',
				de: 'Leg einen Index auf `orders` an, der die offenen Bestellungen findet und sie zugleich nach Datum sortiert hält: seine Spalten sind `status`, dann `ordered_on`'
			},
			query: {
				sql: `SELECT ${pgIndex('orders', '(status, ordered_on')} AS pending_index`,
				sqlite: `SELECT ${sqliteIndex('orders', ['status', 'ordered_on'])} AS pending_index`
			},
			change: 'CREATE INDEX orders_status_date_idx ON orders (status, ordered_on)'
		},
		{
			id: 'lookup',
			label: {
				en: 'Find the customer with the email `Mia.W@Example.com`, whatever its case: `id` and `name`',
				de: 'Finde die Person mit der E-Mail `Mia.W@Example.com`, egal in welcher Schreibweise: `id` und `name`'
			},
			query: "SELECT id, name FROM customers WHERE LOWER(email) = LOWER('Mia.W@Example.com')"
		},
		{
			id: 'email-index',
			label: {
				en: 'Create an index on `customers` for `LOWER(email)`',
				de: 'Leg einen Index auf `customers` für `LOWER(email)` an'
			},
			query: {
				sql: `SELECT ${pgIndex('customers', '(lower(email))')} AS email_index`,
				sqlite: String.raw`SELECT (SELECT COUNT(*) FROM sqlite_master
    WHERE type = 'index' AND tbl_name = 'customers'
      AND REPLACE(sql, ' ', '') LIKE '%(LOWER(email))%') > 0 AS email_index`
			},
			change: 'CREATE INDEX customers_email_lower_idx ON customers (LOWER(email))'
		}
	],
	hints: [
		{
			en: "The packing list is a filter and a sort: `WHERE status = 'pending' ORDER BY ordered_on`. For the help desk, compare both sides in lower case: `WHERE LOWER(email) = LOWER('Mia.W@Example.com')`.",
			de: "Die Packliste ist ein Filter und eine Sortierung: `WHERE status = 'pending' ORDER BY ordered_on`. Für den Kundendienst vergleichst du beide Seiten kleingeschrieben: `WHERE LOWER(email) = LOWER('Mia.W@Example.com')`."
		},
		{
			en: 'In an index over two columns, the order matters. `(status, ordered_on)` keeps all pending orders next to each other, already sorted by date, so the database needs neither a scan nor a sort.',
			de: 'In einem Index über zwei Spalten zählt die Reihenfolge. `(status, ordered_on)` hält alle offenen Bestellungen nebeneinander, schon nach Datum sortiert, also braucht die Datenbank weder einen Scan noch eine Sortierung.'
		},
		{
			en: 'An index can hold the result of an expression instead of a column: `CREATE INDEX customers_email_lower_idx ON customers (LOWER(email))`. A query that uses exactly the same expression can use it.',
			de: 'Ein Index kann statt einer Spalte das Ergebnis eines Ausdrucks halten: `CREATE INDEX customers_email_lower_idx ON customers (LOWER(email))`. Eine Abfrage mit genau demselben Ausdruck kann ihn nutzen.'
		}
	],
	success: {
		en: 'The packing screen now reads the pending orders straight out of the index, already in date order, and the help desk finds a customer whatever they type. Each index was built for one query: its columns, their order and even the expression come from that query’s WHERE and ORDER BY.',
		de: 'Der Packbildschirm liest die offenen Bestellungen jetzt direkt aus dem Index, schon nach Datum sortiert, und der Kundendienst findet jede Person, egal wie sie ihre Adresse schreibt. Jeder Index wurde für eine Abfrage gebaut: Seine Spalten, ihre Reihenfolge und sogar der Ausdruck kommen aus dem WHERE und ORDER BY dieser Abfrage.'
	},
	start: 'SELECT id, name, email FROM customers;'
};

export default [orderHistory, backOffice];
