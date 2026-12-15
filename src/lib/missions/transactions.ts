// Chapter 15 missions: transactions. State goals (see types.ts); the mission page counts them only
// once no transaction is open, so the changes have to be committed. The reference changes open the
// transaction in the first state goal and commit it in the last one.
import type { Mission } from './types.ts';

const newOrder: Mission = {
	id: 'transactions-new-order',
	chapter: 'transactions',
	title: { en: 'A first order', de: 'Eine erste Bestellung' },
	story: {
		en: `Jonas Weber (customer 10) has just placed his first order, on \`2024-12-02\`: one copy of **Bread and Time** (book 7) and two copies of **Night Kitchen Notes** (book 12).

Record it as order 19: the order itself, its two items at the books’ current prices, and the copies taken from stock. These changes only make sense together, so put them in one transaction.`,
		de: `Jonas Weber (Kunde 10) hat gerade seine erste Bestellung aufgegeben, am \`2024-12-02\`: ein Exemplar von **Bread and Time** (Buch 7) und zwei Exemplare von **Night Kitchen Notes** (Buch 12).

Erfasse sie als Bestellung 19: die Bestellung selbst, ihre beiden Positionen zu den aktuellen Preisen der Bücher und die Exemplare, die vom Bestand abgehen. Diese Änderungen ergeben nur zusammen Sinn, also pack sie in eine Transaktion.`
	},
	goals: [
		{
			id: 'order',
			label: {
				en: 'Order 19 exists: customer 10, ordered on `2024-12-02`, status `pending`',
				de: 'Bestellung 19 gibt es: Kunde 10, bestellt am `2024-12-02`, Status `pending`'
			},
			query: 'SELECT id, customer_id, ordered_on, status FROM orders WHERE id = 19',
			change: `BEGIN;
INSERT INTO orders (id, customer_id, ordered_on, status)
VALUES (19, 10, '2024-12-02', 'pending')`
		},
		{
			id: 'items',
			label: {
				en: 'Order 19 has two items: book 7 once at 24.00, book 12 twice at 11.00',
				de: 'Bestellung 19 hat zwei Positionen: Buch 7 einmal zu 24.00, Buch 12 zweimal zu 11.00'
			},
			query:
				'SELECT order_id, book_id, quantity, unit_price FROM order_items WHERE order_id = 19 ORDER BY book_id',
			change: `INSERT INTO order_items (order_id, book_id, quantity, unit_price) VALUES
  (19, 7, 1, 24.00),
  (19, 12, 2, 11.00)`
		},
		{
			id: 'stock',
			label: {
				en: 'The copies are taken from stock (book 7: 2 → 1, book 12: 8 → 6), the other books are unchanged, and everything is committed',
				de: 'Die Exemplare sind vom Bestand abgezogen (Buch 7: 2 → 1, Buch 12: 8 → 6), die anderen Bücher sind unverändert, und alles ist gespeichert'
			},
			query: 'SELECT id, stock FROM books ORDER BY id',
			change: `UPDATE books SET stock = stock - 1 WHERE id = 7;
UPDATE books SET stock = stock - 2 WHERE id = 12;
COMMIT`
		}
	],
	hints: [
		{
			en: 'Start with `BEGIN;` and end with `COMMIT;`. Everything in between is saved together, or not at all.',
			de: 'Fang mit `BEGIN;` an und hör mit `COMMIT;` auf. Alles dazwischen wird zusammen gespeichert oder gar nicht.'
		},
		{
			en: "The order is one row: `INSERT INTO orders (id, customer_id, ordered_on, status) VALUES (19, 10, '2024-12-02', 'pending')`.",
			de: "Die Bestellung ist eine Zeile: `INSERT INTO orders (id, customer_id, ordered_on, status) VALUES (19, 10, '2024-12-02', 'pending')`."
		},
		{
			en: 'One INSERT can add both items: `INSERT INTO order_items (order_id, book_id, quantity, unit_price) VALUES (19, 7, 1, 24.00), (19, 12, 2, 11.00)`.',
			de: 'Ein INSERT kann beide Positionen hinzufügen: `INSERT INTO order_items (order_id, book_id, quantity, unit_price) VALUES (19, 7, 1, 24.00), (19, 12, 2, 11.00)`.'
		},
		{
			en: 'Change the stock relative to what is stored: `UPDATE books SET stock = stock - 2 WHERE id = 12`. If a step goes wrong before the COMMIT, `ROLLBACK` takes back everything since BEGIN.',
			de: 'Ändere den Bestand relativ zum gespeicherten Wert: `UPDATE books SET stock = stock - 2 WHERE id = 12`. Geht vor dem COMMIT ein Schritt schief, nimmt `ROLLBACK` alles seit BEGIN zurück.'
		}
	],
	success: {
		en: 'Order 19 is in the books, with both items and the right stock, and nobody could ever have seen it half done: until the COMMIT, the changes existed only in your session.',
		de: 'Bestellung 19 ist erfasst, mit beiden Positionen und dem richtigen Bestand, und niemand hätte sie je halb fertig sehen können: Bis zum COMMIT gab es die Änderungen nur in deiner Sitzung.'
	},
	start: 'SELECT id, title, price, stock FROM books WHERE id IN (7, 12);'
};

const cancelOrder: Mission = {
	id: 'transactions-cancel-order',
	chapter: 'transactions',
	title: { en: 'A cancelled order', de: 'Eine stornierte Bestellung' },
	story: {
		en: `Mia Wong (customer 5) has called: please cancel her order 14, it hasn’t been shipped yet.

Cancelling takes two changes that belong together: the order gets the status \`cancelled\`, and the books in it go back into stock. If only one of them happened, the shop would either sell copies it doesn’t have or keep copies it could sell. Check what the order contains, then make both changes in one transaction.`,
		de: `Mia Wong (Kundin 5) hat angerufen: Bitte ihre Bestellung 14 stornieren, sie ist noch nicht verschickt.

Zum Stornieren gehören zwei Änderungen, die zusammengehören: Die Bestellung bekommt den Status \`cancelled\`, und die Bücher darin gehen zurück in den Bestand. Geschähe nur eine davon, würde der Laden entweder Exemplare verkaufen, die er nicht hat, oder Exemplare zurückhalten, die er verkaufen könnte. Schau nach, was die Bestellung enthält, und mach dann beide Änderungen in einer Transaktion.`
	},
	goals: [
		{
			id: 'items',
			label: {
				en: 'List the items of order 14: `book_id` and `quantity`',
				de: 'Zeig die Positionen von Bestellung 14: `book_id` und `quantity`'
			},
			query: 'SELECT book_id, quantity FROM order_items WHERE order_id = 14'
		},
		{
			id: 'cancelled',
			label: {
				en: 'Order 14 has the status `cancelled`; every other order keeps its status',
				de: 'Bestellung 14 hat den Status `cancelled`; jede andere Bestellung behält ihren Status'
			},
			query: "SELECT id, status FROM orders WHERE status <> 'shipped' ORDER BY id",
			change: `BEGIN;
UPDATE orders SET status = 'cancelled' WHERE id = 14`
		},
		{
			id: 'restocked',
			label: {
				en: 'The books of order 14 are back in stock, the other books are unchanged, and everything is committed',
				de: 'Die Bücher aus Bestellung 14 sind wieder im Bestand, die anderen Bücher sind unverändert, und alles ist gespeichert'
			},
			query: 'SELECT id, stock FROM books ORDER BY id',
			change: `UPDATE books
SET stock = stock + (
  SELECT quantity FROM order_items
  WHERE order_id = 14 AND book_id = books.id
)
WHERE id IN (SELECT book_id FROM order_items WHERE order_id = 14);
COMMIT`
		}
	],
	hints: [
		{
			en: 'First look: `SELECT book_id, quantity FROM order_items WHERE order_id = 14`. Two books, one copy each.',
			de: 'Erst nachsehen: `SELECT book_id, quantity FROM order_items WHERE order_id = 14`. Zwei Bücher, je ein Exemplar.'
		},
		{
			en: "Then `BEGIN;` and the status: `UPDATE orders SET status = 'cancelled' WHERE id = 14`. Without the WHERE, every order would be cancelled; that is what ROLLBACK is for.",
			de: "Dann `BEGIN;` und der Status: `UPDATE orders SET status = 'cancelled' WHERE id = 14`. Ohne WHERE wäre jede Bestellung storniert; dafür gibt es ROLLBACK."
		},
		{
			en: 'Put the copies back with one UPDATE per book (`SET stock = stock + 1 WHERE id = 3`, then book 12), check with a SELECT, and finish with `COMMIT;`.',
			de: 'Leg die Exemplare mit einem UPDATE pro Buch zurück (`SET stock = stock + 1 WHERE id = 3`, dann Buch 12), prüf mit einem SELECT und schließ mit `COMMIT;` ab.'
		},
		{
			en: 'One UPDATE for every book of the order works too, with subqueries: `UPDATE books SET stock = stock + (SELECT quantity FROM order_items WHERE order_id = 14 AND book_id = books.id) WHERE id IN (SELECT book_id FROM order_items WHERE order_id = 14)`.',
			de: 'Es geht auch mit einem UPDATE für alle Bücher der Bestellung, mit Unterabfragen: `UPDATE books SET stock = stock + (SELECT quantity FROM order_items WHERE order_id = 14 AND book_id = books.id) WHERE id IN (SELECT book_id FROM order_items WHERE order_id = 14)`.'
		}
	],
	success: {
		en: 'Order 14 is cancelled and its two copies are back on the shelf, saved in the same moment. The order’s items stay in the database: they record what was ordered, and the status says it was cancelled.',
		de: 'Bestellung 14 ist storniert, und ihre zwei Exemplare stehen wieder im Regal, gespeichert im selben Moment. Die Positionen der Bestellung bleiben in der Datenbank: Sie halten fest, was bestellt war, und der Status sagt, dass storniert wurde.'
	},
	start: 'SELECT id, customer_id, ordered_on, status FROM orders WHERE customer_id = 5;'
};

export default [newOrder, cancelOrder];
