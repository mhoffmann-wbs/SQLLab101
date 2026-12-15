import type { TxPanel } from '../panel.ts';

/** Customer 10 orders one copy of book 7: three statements that belong together. */
export const orderSteps = [
	"INSERT INTO orders (id, customer_id, ordered_on, status)\nVALUES (19, 10, '2024-10-15', 'pending')",
	'INSERT INTO order_items (order_id, book_id, quantity, unit_price)\nVALUES (19, 7, 1, 24.00)',
	'UPDATE books SET stock = stock - 1 WHERE id = 7'
];

/** Without a transaction: the stock goes down, the order item fails (order 19 doesn't exist). */
export const autocommit: TxPanel = {
	snippet: `UPDATE books SET stock = stock - 1 WHERE id = 7;
${orderSteps[1]};
SELECT title, stock FROM books WHERE id = 7;`,
	expect: {
		postgres: [
			'UPDATE 1',
			/^! insert or update on table "order_items" violates foreign key constraint/,
			'Bread and Time | 1'
		],
		sqlite: ['UPDATE 1', '! FOREIGN KEY constraint failed', 'Bread and Time | 1']
	}
};

const check = `SELECT o.id, o.status, b.title, b.stock
FROM orders o
JOIN order_items i ON i.order_id = o.id
JOIN books b ON b.id = i.book_id
WHERE o.id = 19;`;

const order = (begin: string) => `${begin};
${orderSteps.join(';\n')};
COMMIT;
${check}`;

export const placeOrder: TxPanel = {
	snippet: {
		sql: order('BEGIN'),
		mysql: order('START TRANSACTION'),
		features: ['startTransaction']
	},
	expect: {
		postgres: [
			'BEGIN',
			'INSERT 1',
			'INSERT 1',
			'UPDATE 1',
			'COMMIT',
			'19 | pending | Bread and Time | 1'
		],
		sqlite: [
			'BEGIN',
			'INSERT 1',
			'INSERT 1',
			'UPDATE 1',
			'COMMIT',
			'19 | pending | Bread and Time | 1'
		]
	}
};

const undo = (begin: string) => `${begin};
DELETE FROM order_items;
SELECT COUNT(*) AS items FROM order_items;
ROLLBACK;
SELECT COUNT(*) AS items FROM order_items;`;

export const rollback: TxPanel = {
	snippet: { sql: undo('BEGIN'), mysql: undo('START TRANSACTION'), features: ['startTransaction'] },
	expect: {
		postgres: ['BEGIN', 'DELETE 26', '0', 'ROLLBACK', '26'],
		sqlite: ['BEGIN', 'DELETE 26', '0', 'ROLLBACK', '26']
	}
};
