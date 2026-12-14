// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	managers:
		'SELECT e.name, e.role, m.name AS manager FROM employees e LEFT JOIN employees m ON m.id = e.manager_id',
	everyPair:
		"SELECT e.name, c.name AS category FROM employees e CROSS JOIN categories c WHERE e.role = 'Bookseller'"
} satisfies Record<string, string>;
