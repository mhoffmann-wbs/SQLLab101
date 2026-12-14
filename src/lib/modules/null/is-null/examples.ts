// Queries this module visualises. crosscheck.test.ts runs each one on the teaching engine and on both
// real engines, so the visuals can never show a result the databases wouldn't give.
export default {
	noEmail: 'SELECT name, email FROM customers WHERE email IS NULL',
	hasCity: 'SELECT name, city FROM customers WHERE city IS NOT NULL',
	orUnknown: "SELECT name, city FROM customers WHERE city <> 'Berlin' OR city IS NULL",
	notIn: "SELECT name, city FROM customers WHERE city NOT IN ('Berlin', NULL)"
} satisfies Record<string, string>;
