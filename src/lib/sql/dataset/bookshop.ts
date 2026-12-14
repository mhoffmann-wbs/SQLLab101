import type { TableDef } from './types.ts';

/*
 * The storyline database: a small online bookshop. Small enough to show whole tables in the visuals,
 * with deliberate edge cases for later chapters:
 *  - NULLs: an author without birth year, a customer without email, customers without city,
 *    a book without category, a book without price, the owner without manager.
 *  - Unmatched rows for outer joins: author 8 has no books, category 5 has no books, customers 8 and
 *    10 have no orders, books 9 and 16 were never ordered.
 *  - A self-reference: employees.manager_id → employees.id.
 *  - Order 13 sold book 4 below its list price (unit_price ≠ books.price).
 * Tables are listed in dependency order (referenced tables first).
 */
export const bookshop: TableDef[] = [
	{
		name: 'authors',
		description: {
			en: 'People who wrote the books.',
			de: 'Die Menschen, die die Bücher geschrieben haben.'
		},
		primaryKey: ['id'],
		columns: [
			{ name: 'id', type: 'int' },
			{ name: 'name', type: 'text', notNull: true },
			{ name: 'country', type: 'text' },
			{ name: 'born_year', type: 'int' }
		],
		rows: [
			[1, 'Mara Quill', 'UK', 1978],
			[2, 'Ivo Lenz', 'Germany', 1985],
			[3, 'Sana Ito', 'Japan', 1990],
			[4, 'Leo Barros', 'Brazil', 1972],
			[5, 'Nina Holt', 'USA', 1981],
			[6, 'Tomas Weber', 'Germany', 1969],
			[7, 'Ada Okafor', 'Nigeria', 1988],
			[8, 'Rui Costa', 'Portugal', null]
		]
	},
	{
		name: 'categories',
		description: {
			en: 'Shelves the books are sorted into.',
			de: 'Regale, in die die Bücher einsortiert sind.'
		},
		primaryKey: ['id'],
		columns: [
			{ name: 'id', type: 'int' },
			{ name: 'name', type: 'text', notNull: true, unique: true }
		],
		rows: [
			[1, 'Fiction'],
			[2, 'Science'],
			[3, 'History'],
			[4, 'Cooking'],
			[5, 'Poetry']
		]
	},
	{
		name: 'books',
		description: { en: 'Everything the shop sells.', de: 'Alles, was der Laden verkauft.' },
		primaryKey: ['id'],
		columns: [
			{ name: 'id', type: 'int' },
			{ name: 'title', type: 'text', notNull: true },
			{ name: 'author_id', type: 'int', notNull: true, references: 'authors.id' },
			{ name: 'category_id', type: 'int', references: 'categories.id' },
			{ name: 'published_year', type: 'int' },
			{ name: 'price', type: 'decimal' },
			{ name: 'stock', type: 'int', notNull: true }
		],
		rows: [
			[1, 'The Silent Shore', 1, 1, 2019, 14.9, 12],
			[2, 'Numbers in the Rain', 2, 2, 2021, 22.5, 4],
			[3, 'A Map of Tea', 3, 4, 2015, 9.99, 0],
			[4, 'Quiet Engines', 1, 1, 2023, 18.0, 7],
			[5, 'The Salt Road', 4, 3, 2008, 16.5, 3],
			[6, 'Small Stars', 5, 2, 2017, 12.0, 15],
			[7, 'Bread and Time', 6, 4, 2012, 24.0, 2],
			[8, 'River of Glass', 4, 1, 2020, 13.5, 9],
			[9, 'The Long Winter Market', 6, 3, 1999, 19.9, 1],
			[10, 'Seven Bridges', 7, 1, 2022, 15.0, 20],
			[11, 'Cells and Circuits', 5, 2, 2024, 29.9, 6],
			[12, 'Night Kitchen Notes', 3, 4, 2018, 11.0, 8],
			[13, 'Untitled Draft', 7, null, 2024, 8.0, 0],
			[14, 'The Glass Archive', 2, 3, 2016, 21.0, 5],
			[15, 'Paper Lanterns', 3, 1, 2023, 13.9, 11],
			[16, 'The Weather Book', 5, 2, 2025, null, 0]
		]
	},
	{
		name: 'customers',
		description: {
			en: 'People who have an account in the shop.',
			de: 'Menschen mit einem Konto im Laden.'
		},
		primaryKey: ['id'],
		columns: [
			{ name: 'id', type: 'int' },
			{ name: 'name', type: 'text', notNull: true },
			{ name: 'email', type: 'text', unique: true },
			{ name: 'city', type: 'text' },
			{ name: 'country', type: 'text', notNull: true },
			{ name: 'joined_on', type: 'date', notNull: true }
		],
		rows: [
			[1, 'Emma Schulz', 'emma@example.com', 'Berlin', 'Germany', '2022-03-14'],
			[2, 'Liam Turner', 'liam.t@example.com', 'London', 'UK', '2021-11-02'],
			[3, 'Sofia Rossi', null, 'Rome', 'Italy', '2023-01-20'],
			[4, 'Noah Becker', 'noah@example.com', 'Hamburg', 'Germany', '2022-07-08'],
			[5, 'Mia Wong', 'mia.w@example.com', 'London', 'UK', '2023-05-30'],
			[6, 'Lucas Martin', 'lucas@example.com', null, 'France', '2024-02-11'],
			[7, 'Hannah Klein', 'hannah@example.com', 'Berlin', 'Germany', '2021-06-19'],
			[8, 'Oliver Smith', 'oliver@example.com', 'Manchester', 'UK', '2024-09-03'],
			[9, 'Lea Fischer', 'lea.f@example.com', 'Munich', 'Germany', '2023-08-25'],
			[10, 'Jonas Weber', 'jonas@example.com', null, 'Germany', '2024-12-01']
		]
	},
	{
		name: 'orders',
		description: { en: 'One row per checkout.', de: 'Eine Zeile pro Bestellung.' },
		primaryKey: ['id'],
		columns: [
			{ name: 'id', type: 'int' },
			{ name: 'customer_id', type: 'int', notNull: true, references: 'customers.id' },
			{ name: 'ordered_on', type: 'date', notNull: true },
			{ name: 'status', type: 'text', notNull: true }
		],
		rows: [
			[1, 1, '2024-01-05', 'shipped'],
			[2, 2, '2024-01-17', 'shipped'],
			[3, 1, '2024-02-03', 'shipped'],
			[4, 3, '2024-02-20', 'cancelled'],
			[5, 4, '2024-03-11', 'shipped'],
			[6, 5, '2024-03-28', 'shipped'],
			[7, 7, '2024-04-02', 'shipped'],
			[8, 2, '2024-04-15', 'shipped'],
			[9, 6, '2024-05-09', 'pending'],
			[10, 9, '2024-05-21', 'shipped'],
			[11, 1, '2024-06-01', 'shipped'],
			[12, 7, '2024-06-18', 'cancelled'],
			[13, 4, '2024-07-04', 'shipped'],
			[14, 5, '2024-07-22', 'pending'],
			[15, 9, '2024-08-09', 'shipped'],
			[16, 3, '2024-08-30', 'shipped'],
			[17, 2, '2024-09-12', 'shipped'],
			[18, 7, '2024-10-01', 'pending']
		]
	},
	{
		name: 'order_items',
		description: {
			en: 'The books in each order. One row per book and order.',
			de: 'Die Bücher in jeder Bestellung. Eine Zeile pro Buch und Bestellung.'
		},
		primaryKey: ['order_id', 'book_id'],
		columns: [
			{ name: 'order_id', type: 'int', notNull: true, references: 'orders.id' },
			{ name: 'book_id', type: 'int', notNull: true, references: 'books.id' },
			{ name: 'quantity', type: 'int', notNull: true },
			{ name: 'unit_price', type: 'decimal', notNull: true }
		],
		rows: [
			[1, 1, 1, 14.9],
			[1, 3, 2, 9.99],
			[2, 2, 1, 22.5],
			[3, 4, 1, 18.0],
			[3, 6, 1, 12.0],
			[3, 10, 2, 15.0],
			[4, 7, 1, 24.0],
			[5, 5, 1, 16.5],
			[5, 8, 1, 13.5],
			[6, 1, 1, 14.9],
			[7, 11, 1, 29.9],
			[7, 2, 1, 22.5],
			[8, 12, 3, 11.0],
			[9, 15, 1, 13.9],
			[10, 10, 1, 15.0],
			[10, 1, 1, 14.9],
			[11, 14, 1, 21.0],
			[12, 6, 2, 12.0],
			[13, 4, 1, 16.0],
			[14, 3, 1, 9.99],
			[14, 12, 1, 11.0],
			[15, 13, 1, 8.0],
			[16, 8, 2, 13.5],
			[17, 11, 1, 29.9],
			[18, 15, 2, 13.9],
			[18, 7, 1, 24.0]
		]
	},
	{
		name: 'employees',
		description: {
			en: 'The people working in the shop. manager_id points to another employee.',
			de: 'Die Menschen, die im Laden arbeiten. manager_id zeigt auf eine andere Person im Team.'
		},
		primaryKey: ['id'],
		columns: [
			{ name: 'id', type: 'int' },
			{ name: 'name', type: 'text', notNull: true },
			{ name: 'role', type: 'text', notNull: true },
			{ name: 'manager_id', type: 'int', references: 'employees.id' },
			{ name: 'hired_on', type: 'date', notNull: true },
			{ name: 'salary', type: 'int', notNull: true }
		],
		rows: [
			[1, 'Clara Brandt', 'Owner', null, '2015-04-01', 6200],
			[2, 'Felix Wagner', 'Store manager', 1, '2017-09-15', 4300],
			[3, 'Aylin Demir', 'Bookseller', 2, '2019-02-01', 3100],
			[4, 'Marco Ricci', 'Bookseller', 2, '2021-06-10', 2950],
			[5, 'Julia Novak', 'Online shop', 1, '2020-03-01', 3600],
			[6, 'Ben Ortiz', 'Warehouse', 5, '2022-11-07', 2700],
			[7, 'Paula Kim', 'Warehouse', 5, '2024-01-15', 2600]
		]
	}
];
