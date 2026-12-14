// Chapter 1 missions: tables & databases.
import type { Mission } from './types.ts';

const firstLook: Mission = {
	id: 'tables-first-look',
	chapter: 'tables',
	title: { en: 'First day at the bookshop', de: 'Erster Tag im Buchladen' },
	story: {
		en: `It's your first day at the online bookshop. The owner gives you access to the database and says: "Have a look around before you touch anything."

Open the three tables you will need most: the books, the customers and their orders. \`SELECT * FROM books\` shows every row and every column of \`books\`.`,
		de: `Heute ist dein erster Tag im Online-Buchladen. Die Inhaberin gibt dir Zugriff auf die Datenbank und sagt: „Sieh dich erst einmal um, bevor du etwas anfasst.“

Öffne die drei Tabellen, die du am häufigsten brauchen wirst: die Bücher, die Kundschaft und ihre Bestellungen. \`SELECT * FROM books\` zeigt alle Zeilen und alle Spalten von \`books\`.`
	},
	goals: [
		{
			id: 'books',
			label: { en: 'Show the whole books table', de: 'Zeig die ganze Tabelle books' },
			query: 'SELECT * FROM books'
		},
		{
			id: 'customers',
			label: { en: 'Show the whole customers table', de: 'Zeig die ganze Tabelle customers' },
			query: 'SELECT * FROM customers'
		},
		{
			id: 'orders',
			label: { en: 'Show the whole orders table', de: 'Zeig die ganze Tabelle orders' },
			query: 'SELECT * FROM orders'
		}
	],
	hints: [
		{
			en: 'Run the query in the editor as it is. Then change only the table name after `FROM`.',
			de: 'Führe die Abfrage im Editor so aus, wie sie ist. Ändere dann nur den Tabellennamen nach `FROM`.'
		},
		{
			en: 'The table names are `books`, `customers` and `orders`, all in lower case and in the plural.',
			de: 'Die Tabellen heißen `books`, `customers` und `orders`: klein geschrieben und im Plural.'
		},
		{
			en: 'You can run several queries at once: end each one with a semicolon, e.g. `SELECT * FROM customers; SELECT * FROM orders;`',
			de: 'Du kannst mehrere Abfragen auf einmal ausführen, wenn jede mit einem Semikolon endet, z. B. `SELECT * FROM customers; SELECT * FROM orders;`'
		}
	],
	success: {
		en: 'You have seen the three tables at the heart of the shop. Every order row points to a customer through `customer_id`.',
		de: 'Du hast die drei wichtigsten Tabellen des Ladens gesehen. Jede Bestellung verweist über `customer_id` auf eine Kundin oder einen Kunden.'
	},
	start: 'SELECT * FROM books;'
};

const columnTypes: Mission = {
	id: 'tables-column-types',
	chapter: 'tables',
	title: { en: 'What goes in each column?', de: 'Was gehört in welche Spalte?' },
	story: {
		en: `The owner wants to add a new customer by hand and asks you: "Which columns does a customer have, and what kind of value goes into each?"

The database can answer that itself. In PostgreSQL and MySQL, the table \`information_schema.columns\` describes every column. In SQLite, \`pragma_table_info('customers')\` does the same job. Show two columns: the column name and its data type.`,
		de: `Die Inhaberin möchte eine neue Kundin von Hand eintragen und fragt dich: „Welche Spalten hat ein Kunde, und welche Art von Wert gehört in jede?“

Das kann dir die Datenbank selbst sagen. In PostgreSQL und MySQL beschreibt die Tabelle \`information_schema.columns\` jede Spalte. In SQLite erledigt \`pragma_table_info('customers')\` dasselbe. Zeig zwei Spalten: den Spaltennamen und seinen Datentyp.`
	},
	goals: [
		{
			id: 'customers',
			label: {
				en: 'List the columns of customers with their data types',
				de: 'Liste die Spalten von customers mit ihren Datentypen auf'
			},
			query: {
				sql: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'customers'",
				sqlite: "SELECT name, type FROM pragma_table_info('customers')",
				mysql:
					"SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'customers'"
			}
		},
		{
			id: 'orders',
			label: {
				en: 'Do the same for orders',
				de: 'Mach dasselbe für orders'
			},
			query: {
				sql: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'orders'",
				sqlite: "SELECT name, type FROM pragma_table_info('orders')",
				mysql:
					"SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'orders'"
			}
		}
	],
	hints: [
		{
			en: 'The module "Data types" in chapter 1 asks the database about the columns of `books`. Start from that query.',
			de: 'Das Modul „Datentypen“ in Kapitel 1 fragt die Datenbank nach den Spalten von `books`. Fang mit dieser Abfrage an.'
		},
		{
			en: 'In PostgreSQL the two columns are called `column_name` and `data_type`; in SQLite `pragma_table_info` calls them `name` and `type`.',
			de: 'In PostgreSQL heißen die beiden Spalten `column_name` und `data_type`; in SQLite nennt `pragma_table_info` sie `name` und `type`.'
		},
		{
			en: "PostgreSQL: `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'customers'`. SQLite: `SELECT name, type FROM pragma_table_info('customers')`.",
			de: "PostgreSQL: `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'customers'`. SQLite: `SELECT name, type FROM pragma_table_info('customers')`."
		}
	],
	success: {
		en: 'A customer has a whole number as id, text for name, email, city and country, and a date for `joined_on`. Each dialect names the types a little differently.',
		de: 'Eine Kundin hat eine ganze Zahl als id, Text für Name, E-Mail, Stadt und Land und ein Datum für `joined_on`. Jeder Dialekt benennt die Typen etwas anders.'
	},
	start: {
		sql: "SELECT column_name, data_type\nFROM information_schema.columns\nWHERE table_name = 'books';",
		sqlite: "SELECT name, type\nFROM pragma_table_info('books');",
		mysql:
			"SELECT column_name, data_type\nFROM information_schema.columns\nWHERE table_schema = DATABASE() AND table_name = 'books';"
	}
};

export default [firstLook, columnTypes];
