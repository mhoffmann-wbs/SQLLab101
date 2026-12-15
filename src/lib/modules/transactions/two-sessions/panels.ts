import type { TxPanel } from '../panel.ts';

const sell = 'UPDATE books SET stock = stock - 1 WHERE id = 7 AND stock > 0';

/** Three sales of the last two copies: the third changes no row. */
export const atomic: TxPanel = {
	snippet: `${sell};\n${sell};\n${sell};\nSELECT title, stock FROM books WHERE id = 7;`,
	expect: {
		postgres: ['UPDATE 1', 'UPDATE 1', 'UPDATE 0', 'Bread and Time | 0'],
		sqlite: ['UPDATE 1', 'UPDATE 1', 'UPDATE 0', 'Bread and Time | 0']
	}
};

const lockThenSell = (begin: string, read: string) => `${begin};
${read};
UPDATE books SET stock = stock - 1 WHERE id = 7;
COMMIT;
SELECT title, stock FROM books WHERE id = 7;`;

export const forUpdate: TxPanel = {
	snippet: {
		sql: lockThenSell('BEGIN', 'SELECT stock FROM books WHERE id = 7 FOR UPDATE'),
		sqlite: lockThenSell('BEGIN IMMEDIATE', 'SELECT stock FROM books WHERE id = 7'),
		mysql: lockThenSell('START TRANSACTION', 'SELECT stock FROM books WHERE id = 7 FOR UPDATE'),
		features: ['selectForUpdate']
	},
	expect: {
		postgres: ['BEGIN', '2', 'UPDATE 1', 'COMMIT', 'Bread and Time | 1'],
		sqlite: ['BEGIN', '2', 'UPDATE 1', 'COMMIT', 'Bread and Time | 1']
	}
};
