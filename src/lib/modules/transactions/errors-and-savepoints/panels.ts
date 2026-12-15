import type { TxPanel } from '../panel.ts';

/** Book 7 is already in order 18, so adding it again breaks order_items' primary key. */
export const duplicateItem =
	'INSERT INTO order_items (order_id, book_id, quantity, unit_price)\nVALUES (18, 7, 1, 24.00)';
const take = 'UPDATE books SET stock = stock - 1 WHERE id = 7';
const look = 'SELECT title, stock FROM books WHERE id = 7';

/** The statements the lesson steps through; `errorInside` adds a final look. */
export const flowStatements = ['BEGIN', take, duplicateItem, look, 'COMMIT'];

const inside = (begin: string) => [begin, ...flowStatements.slice(1), look].join(';\n') + ';';

export const errorInside: TxPanel = {
	snippet: {
		sql: inside('BEGIN'),
		mysql: inside('START TRANSACTION'),
		features: ['errorInTransaction', 'startTransaction']
	},
	expect: {
		postgres: [
			'BEGIN',
			'UPDATE 1',
			'! duplicate key value violates unique constraint "order_items_pkey"',
			'! current transaction is aborted, commands ignored until end of transaction block',
			'ROLLBACK',
			'Bread and Time | 2'
		],
		sqlite: [
			'BEGIN',
			'UPDATE 1',
			'! UNIQUE constraint failed: order_items.order_id, order_items.book_id',
			'Bread and Time | 1',
			'COMMIT',
			'Bread and Time | 1'
		]
	}
};

const withSavepoint = (begin: string) => `${begin};
${take};
SAVEPOINT before_item;
${duplicateItem};
ROLLBACK TO SAVEPOINT before_item;
UPDATE order_items SET quantity = quantity + 1
WHERE order_id = 18 AND book_id = 7;
COMMIT;
SELECT i.quantity, b.stock
FROM order_items i
JOIN books b ON b.id = i.book_id
WHERE i.order_id = 18 AND i.book_id = 7;`;

export const savepoint: TxPanel = {
	snippet: {
		sql: withSavepoint('BEGIN'),
		mysql: withSavepoint('START TRANSACTION'),
		features: ['savepoints', 'startTransaction']
	},
	expect: {
		postgres: [
			'BEGIN',
			'UPDATE 1',
			'SAVEPOINT',
			'! duplicate key value violates unique constraint "order_items_pkey"',
			'ROLLBACK',
			'UPDATE 1',
			'COMMIT',
			'2 | 1'
		],
		sqlite: [
			'BEGIN',
			'UPDATE 1',
			'SAVEPOINT',
			'! UNIQUE constraint failed: order_items.order_id, order_items.book_id',
			'ROLLBACK',
			'UPDATE 1',
			'COMMIT',
			'2 | 1'
		]
	}
};

const giftCards = (begin: string) => `${begin};
CREATE TABLE gift_cards (
  code TEXT PRIMARY KEY,
  amount NUMERIC(6, 2) NOT NULL
);
INSERT INTO gift_cards (code, amount) VALUES ('XMAS-25', 25.00);
ROLLBACK;
SELECT * FROM gift_cards;`;

export const ddl: TxPanel = {
	snippet: {
		sql: giftCards('BEGIN'),
		mysql: giftCards('START TRANSACTION'),
		features: ['transactionalDdl']
	},
	expect: {
		postgres: ['BEGIN', 'CREATE', 'INSERT 1', 'ROLLBACK', '! relation "gift_cards" does not exist'],
		sqlite: ['BEGIN', 'CREATE', 'INSERT 1', 'ROLLBACK', '! no such table: gift_cards']
	}
};
