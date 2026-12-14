<script>
	import Lesson from './Lesson.svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import TryThis from '#lib/ui/TryThis.svelte';

	const storedType = {
		sql: 'SELECT title, price, pg_typeof(price) AS type FROM books LIMIT 4',
		sqlite: 'SELECT title, price, typeof(price) AS type FROM books LIMIT 4',
		mysql:
			"SELECT column_name, data_type, numeric_precision, numeric_scale FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'books' AND column_name = 'price'"
	};
	const columnTypes = {
		sql: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'books' ORDER BY ordinal_position",
		sqlite: "SELECT name AS column_name, type AS data_type FROM pragma_table_info('books')",
		mysql:
			"SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'books' ORDER BY ordinal_position"
	};
	const compare = "SELECT '10' < '9' AS as_text, 10 < 9 AS as_number";
</script>

Every column has a **data type**. It is a promise about what the column can hold: whole numbers, decimals, text,
dates, or true/false values. The type also decides what you can do with a value. You can add two numbers, but not
two names. You can sort dates by time, but you cannot take the average of a title.

The main types you will meet:

| Kind          | What it holds                | Example in the bookshop                        |
| ------------- | ---------------------------- | ---------------------------------------------- |
| Whole numbers | `INTEGER`                    | `stock`, `published_year`                      |
| Decimals      | `NUMERIC(10, 2)` / `DECIMAL` | `price` (10 digits, 2 of them after the point) |
| Text          | `TEXT` (`VARCHAR` in MySQL)  | `title`, `city`                                |
| Dates         | `DATE`                       | `joined_on`, `ordered_on`                      |
| True / false  | `BOOLEAN`                    | no column yet, see the dialect notes           |

You choose the types when you create a table. Here is the real `CREATE TABLE` statement of a bookshop table.
Read it line by line: the column name comes first, then its type.

<Lesson />

Ask the database what it knows about the columns of `books`:

<SqlPanel snippet={columnTypes} />

The type changes how values behave. Text is compared character by character, like in a dictionary, so the text
`'10'` comes before `'9'`, because the character `1` comes before `9`. As numbers, 10 is of course bigger than 9:

<SqlPanel snippet={compare} />

That is why you store a price in a number column and not in a text column: only then do sorting
(`ORDER BY price`) and filters like `price < 15` do what you mean. The same goes for dates in a `DATE` column,
which sort in calendar order.

<TryThis>

- Which type would you pick for a phone number: a number or text? What would go wrong with a number (think of a
  leading zero or a `+`)?
- In `books`, which columns are whole numbers, which are text? Does `published_year` need a date type?
- Run `SELECT title, price FROM books ORDER BY price` and look at where "The Weather Book" lands. A missing value
  (NULL) has no type of its own; it can appear in a column of any type.
- Switch the dialect at the top of the page and look at the type names in the `CREATE TABLE` statement. Which
  ones change?

</TryThis>

The types are the same idea everywhere, but the engines treat them with different strictness. Ask the engine what
it actually stored for `price`:

<SqlPanel snippet={storedType} />

**Dialect notes:**

- **Decimals print differently.** In PostgreSQL, `NUMERIC(10, 2)` always prints two decimals: `14.90` and `18.00`.
  SQLite prints `14.9` and `18`. The value is the same; only the printing differs.
- **SQLite has flexible typing.** A column type in SQLite is only a hint (a "type affinity"), not a strict rule.
  Every value carries its own type. In the `price` column, `typeof(price)` reports `real` for 14.9 but `integer`
  for 18, because SQLite stores a whole number like 18.00 as an integer. SQLite would even accept the text
  `'hello'` in an `INTEGER` column, while PostgreSQL rejects it with an error like `invalid input syntax for type
integer`.
- **SQLite has no date type.** A `DATE` column holds ordinary text such as `'2022-03-14'`; `typeof(joined_on)`
  returns `text`, while PostgreSQL's `pg_typeof(joined_on)` returns `date`. ISO dates written as year-month-day
  still sort correctly as text.
- **SQLite and MySQL have no real boolean.** `TRUE` and `FALSE` are stored and printed as `1` and `0`. Only
  PostgreSQL has a `boolean` type and prints `true` and `false`. You can see it in the comparison above.

**Takeaway:** every column has a type, and the type decides what you can store, how values are compared and
sorted, and how they print; PostgreSQL enforces it strictly, SQLite treats it as a hint.
