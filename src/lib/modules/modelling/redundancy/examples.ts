// Queries this module visualises. Every one runs after `setup` (one flat table with the data of several
// bookshop tables), on the teaching engine and on both real engines. The rows are copied from the
// bookshop: orders 1, 2, 3 and 6.
export const setup = String.raw`CREATE TABLE sales_flat (
  order_id INTEGER NOT NULL,
  ordered_on DATE NOT NULL,
  customer_name VARCHAR(50) NOT NULL,
  customer_city VARCHAR(50),
  book_title VARCHAR(60) NOT NULL,
  book_price DECIMAL(6, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  PRIMARY KEY (order_id, book_title)
);
INSERT INTO sales_flat
  (order_id, ordered_on, customer_name, customer_city, book_title, book_price, quantity)
VALUES
  (1, '2024-01-05', 'Emma Schulz', 'Berlin', 'The Silent Shore', 14.90, 1),
  (1, '2024-01-05', 'Emma Schulz', 'Berlin', 'A Map of Tea', 9.99, 2),
  (2, '2024-01-17', 'Liam Turner', 'London', 'Numbers in the Rain', 22.50, 1),
  (3, '2024-02-03', 'Emma Schulz', 'Berlin', 'Quiet Engines', 18.00, 1),
  (3, '2024-02-03', 'Emma Schulz', 'Berlin', 'Small Stars', 12.00, 1),
  (3, '2024-02-03', 'Emma Schulz', 'Berlin', 'Seven Bridges', 15.00, 2),
  (6, '2024-03-28', 'Mia Wong', 'London', 'The Silent Shore', 14.90, 1)`;

export default {
	move: String.raw`UPDATE sales_flat
SET customer_city = 'Hamburg'
WHERE order_id = 3`
} satisfies Record<string, string>;
