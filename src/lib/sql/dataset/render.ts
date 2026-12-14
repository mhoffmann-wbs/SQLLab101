import type { Cell, Dialect } from '../types.ts';
import type { ColType, TableDef } from './types.ts';

const TYPES: Record<Dialect, Record<ColType, string>> = {
	postgres: {
		int: 'INTEGER',
		text: 'TEXT',
		decimal: 'NUMERIC(10, 2)',
		date: 'DATE',
		bool: 'BOOLEAN'
	},
	// SQLite: DATE/NUMERIC are only type affinities; dates are stored as ISO text.
	sqlite: {
		int: 'INTEGER',
		text: 'TEXT',
		decimal: 'NUMERIC(10, 2)',
		date: 'DATE',
		bool: 'BOOLEAN'
	},
	mysql: {
		int: 'INT',
		text: 'VARCHAR(100)',
		decimal: 'DECIMAL(10, 2)',
		date: 'DATE',
		bool: 'BOOLEAN'
	}
};

export function literal(value: Cell): string {
	if (value === null) return 'NULL';
	if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
	if (typeof value === 'number') return String(value);
	return `'${value.replaceAll("'", "''")}'`;
}

export function createTable(table: TableDef, dialect: Dialect): string {
	const lines = table.columns.map((c) => {
		let line = `  ${c.name} ${TYPES[dialect][c.type]}`;
		if (c.notNull) line += ' NOT NULL';
		if (c.unique) line += ' UNIQUE';
		return line;
	});
	lines.push(`  PRIMARY KEY (${table.primaryKey.join(', ')})`);
	for (const c of table.columns) {
		if (!c.references) continue;
		const [refTable, refCol] = c.references.split('.');
		lines.push(`  FOREIGN KEY (${c.name}) REFERENCES ${refTable} (${refCol})`);
	}
	return `CREATE TABLE ${table.name} (\n${lines.join(',\n')}\n);`;
}

export function insertRows(table: TableDef): string {
	if (table.rows.length === 0) return '';
	const cols = table.columns.map((c) => c.name).join(', ');
	const values = table.rows.map((r) => `  (${r.map(literal).join(', ')})`).join(',\n');
	return `INSERT INTO ${table.name} (${cols}) VALUES\n${values};`;
}

/** The full script that creates and fills `tables` (in the given order) in `dialect`. */
export function buildScript(tables: TableDef[], dialect: Dialect): string {
	return tables
		.flatMap((t) => [createTable(t, dialect), insertRows(t)])
		.filter(Boolean)
		.join('\n\n');
}
