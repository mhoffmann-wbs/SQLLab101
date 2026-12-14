// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
// Every ORDER BY sorts completely (a unique column or `id` as the last key), because engines may order
// tied rows differently.
export default {
	// Prices without NULL are all different, so this order is complete.
	priceDesc: 'SELECT title, price FROM books WHERE price IS NOT NULL ORDER BY price DESC',
	// category_id + price: no two of these books share both.
	twoKeys:
		'SELECT title, category_id, price FROM books WHERE category_id IS NOT NULL AND price IS NOT NULL ORDER BY category_id, price DESC',
	hiddenKey: 'SELECT title FROM books ORDER BY published_year DESC, id',
	ties: 'SELECT title, stock FROM books ORDER BY stock DESC, id',
	alias:
		'SELECT title, ROUND(price * 0.9, 2) AS sale FROM books WHERE price IS NOT NULL ORDER BY sale DESC, id',
	nulls: 'SELECT title, price FROM books ORDER BY price, id',
	nullsLast: 'SELECT title, price FROM books ORDER BY price NULLS LAST, id'
} satisfies Record<string, string>;
