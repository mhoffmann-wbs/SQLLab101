// CREATE / ALTER / DROP TABLE in the teaching engine. A CREATE TABLE becomes a TableDef (the same shape
// as the dataset's tables), so later statements can insert into it and its constraints are checked by
// dml.ts. Types are mapped per dialect: PostgreSQL and MySQL reject unknown types, SQLite gives every
// type name an affinity. The step shows the table with each column's type and constraints.
import { scaleOf, type ColumnDef, type TableDef } from '../dataset/types.ts';
import type { Cell, Dialect } from '../types.ts';
import {
	constraintKey,
	type AlterTableStmt,
	type ColumnSpec,
	type CreateTableStmt,
	type DdlStmt,
	type DropTableStmt,
	type Query,
	type ReferenceSpec,
	type SelectStmt,
	type TableConstraint
} from './ast.ts';
import { evaluate, type ColInfo } from './evaluate.ts';
import {
	assign,
	checkConstraints,
	columnMissing,
	syntaxError,
	tableColumns,
	tableMissing
} from './dml.ts';
import {
	fail,
	runQuery,
	runSelect,
	type Env,
	type Step,
	type StepColumn,
	type StepRow,
	type StepTable
} from './run.ts';
import { TeachError } from './lexer.ts';

export interface DdlResult {
	steps: Step[];
	/** The table after the statement (no columns after DROP TABLE). */
	result: StepTable;
	tables: TableDef[];
}

const unsupported = (message: string): never => {
	throw new TeachError(message, 'unsupported');
};

/** The column type in a dialect: PostgreSQL and MySQL know a fixed list, SQLite takes any name. */
function columnType(spec: ColumnSpec, dialect: Dialect): Omit<ColumnDef, 'name'> {
	const [a, b] = spec.args;
	const declared = spec.declared;
	switch (spec.typeName) {
		case 'INTEGER':
		case 'INT':
		case 'SMALLINT':
		case 'BIGINT':
			return { type: 'int', declared };
		case 'SERIAL':
		case 'BIGSERIAL':
			if (dialect === 'postgres') return { type: 'int', declared, auto: true, notNull: true };
			if (dialect === 'mysql') {
				if (spec.typeName === 'BIGSERIAL') syntaxError('BIGSERIAL', dialect);
				return { type: 'int', declared, auto: true, notNull: true, unique: true };
			}
			return { type: 'int', declared }; // SQLite: just a type name, nothing is numbered
		case 'TEXT':
			return { type: 'text', declared };
		case 'VARCHAR':
			if (a === undefined && dialect === 'mysql') syntaxError(')', dialect);
			return { type: 'text', declared, length: a };
		case 'CHAR':
		case 'CHARACTER':
			return { type: 'text', declared, length: a ?? 1 };
		case 'NUMERIC':
		case 'DECIMAL':
			if (a === undefined)
				return dialect === 'mysql'
					? { type: 'decimal', declared, precision: 10, scale: 0 }
					: { type: 'decimal', declared, approx: true };
			return { type: 'decimal', declared, precision: a, scale: b ?? 0 };
		case 'REAL':
		case 'FLOAT':
		case 'DOUBLE':
			return { type: 'decimal', declared, approx: true };
		case 'DATE':
			return { type: 'date', declared };
		case 'BOOLEAN':
		case 'BOOL':
			return { type: 'bool', declared };
		case 'TIMESTAMP':
		case 'DATETIME':
		case 'TIME':
		case 'BLOB':
		case 'JSON':
		case 'UUID':
			return unsupported(`The visualiser can't show ${spec.typeName} columns yet`);
	}
	if (dialect === 'postgres') return fail(`type "${spec.typeName.toLowerCase()}" does not exist`);
	if (dialect === 'mysql') return syntaxError(spec.declared, dialect);
	// SQLite's affinity rules
	const t = spec.typeName;
	if (t.includes('INT')) return { type: 'int', declared };
	if (t.includes('CHAR') || t.includes('CLOB') || t.includes('TEXT'))
		return { type: 'text', declared };
	if (t.includes('BLOB')) return unsupported(`The visualiser can't show ${t} columns yet`);
	return { type: 'decimal', declared, approx: true };
}

/** A literal DEFAULT value, stored as the column would store it. */
function defaultValue(spec: ColumnSpec, col: ColumnDef, dialect: Dialect): Cell {
	if (!spec.default) return null;
	const v = evaluate(spec.default, {
		dialect,
		lookup: (_, name) =>
			fail(
				dialect === 'postgres'
					? 'cannot use column reference in DEFAULT expression'
					: dialect === 'sqlite'
						? `default value of column [${col.name}] is not constant`
						: `Invalid default value for '${name}'`
			)
	});
	if (v === null) return null;
	if (col.type === 'decimal' && typeof v === 'number' && dialect !== 'sqlite') {
		const s = scaleOf(col);
		return s === undefined ? v : Math.round(v * 10 ** s) / 10 ** s;
	}
	if (col.type === 'bool' && dialect !== 'postgres' && typeof v === 'boolean') return Number(v);
	return v;
}

function reference(ref: ReferenceSpec, env: Env, self: TableDef | undefined): string | undefined {
	const { dialect } = env;
	const parent = ref.table === self?.name ? self : env.tables.find((t) => t.name === ref.table);
	if (!parent) {
		if (dialect === 'sqlite') return `${ref.table}.${ref.column ?? 'id'}`; // checked on insert
		return fail(
			dialect === 'postgres'
				? `relation "${ref.table}" does not exist`
				: `Failed to open the referenced table '${ref.table}'`
		);
	}
	const column = ref.column ?? parent.primaryKey[0];
	const keyed =
		(parent.primaryKey.length === 1 && parent.primaryKey[0] === column) ||
		parent.columns.some((c) => c.name === column && c.unique) ||
		(parent.uniques ?? []).some((u) => u.length === 1 && u[0] === column);
	if (!column || !keyed) {
		if (dialect === 'postgres')
			fail(`there is no unique constraint matching given keys for referenced table "${ref.table}"`);
		if (dialect === 'mysql')
			fail(
				`Failed to add the foreign key constraint. Missing index for constraint in the referenced table '${ref.table}'`
			);
	}
	return `${ref.table}.${column}`;
}

/** One column of a new table (or of ALTER TABLE … ADD COLUMN). */
function columnDef(spec: ColumnSpec, env: Env, self: TableDef | undefined, pk: boolean): ColumnDef {
	const { dialect } = env;
	const col: ColumnDef = { name: spec.name, ...columnType(spec, dialect) };
	if (spec.notNull) col.notNull = true;
	if (spec.unique) col.unique = true;
	// SQLite reads AUTO_INCREMENT as part of the type name ('INT AUTO_INCREMENT'): nothing is numbered.
	if (spec.auto === 'autoIncrement' && dialect === 'sqlite') {
		col.declared = `${col.declared} AUTO_INCREMENT`;
	} else if (spec.auto) {
		const ok =
			spec.auto === 'identity' || spec.auto === 'identityAlways'
				? dialect === 'postgres'
				: spec.auto === 'autoIncrement'
					? dialect === 'mysql'
					: dialect === 'sqlite';
		if (!ok)
			syntaxError(
				spec.auto === 'autoIncrement'
					? 'AUTO_INCREMENT'
					: spec.auto === 'autoincrement'
						? 'AUTOINCREMENT'
						: dialect === 'sqlite'
							? spec.auto === 'identityAlways'
								? 'IDENTITY'
								: 'AS'
							: 'GENERATED',
				dialect
			);
		if (spec.auto === 'autoincrement' && (spec.declared !== 'INTEGER' || !pk))
			fail('AUTOINCREMENT is only allowed on an INTEGER PRIMARY KEY');
		if (spec.auto === 'autoIncrement' && !pk && !spec.unique)
			fail(
				'Incorrect table definition; there can be only one auto column and it must be defined as a key'
			);
		col.auto = true;
		if (dialect !== 'sqlite') col.notNull = true;
		if (spec.auto === 'identityAlways') col.always = true;
	}
	if (spec.default) col.default = defaultValue(spec, col, dialect);
	if (spec.check) col.check = spec.check.text;
	// MySQL 8 parses a REFERENCES written next to a column but ignores it.
	if (spec.references && dialect !== 'mysql') {
		col.references = reference(spec.references, env, self);
		if (spec.references.onDelete) col.onDelete = spec.references.onDelete;
	}
	return col;
}

/** Short labels for a column's constraints, shown under its name. */
function badges(t: TableDef, c: ColumnDef): string[] {
	const list: string[] = [];
	if (t.primaryKey.includes(c.name)) list.push('PRIMARY KEY');
	if (c.auto) list.push('AUTO');
	if (c.notNull && !t.primaryKey.includes(c.name)) list.push('NOT NULL');
	if (c.unique) list.push('UNIQUE');
	for (const u of t.uniques ?? []) if (u.includes(c.name)) list.push(`UNIQUE (${u.join(', ')})`);
	if (c.default !== undefined && c.default !== null) list.push(`DEFAULT ${c.default}`);
	if (c.check) list.push(`CHECK (${c.check})`);
	if (c.references)
		list.push(`→ ${c.references}${c.onDelete ? ` ON DELETE ${c.onDelete.toUpperCase()}` : ''}`);
	return list;
}

function definedColumns(t: TableDef, dialect: Dialect, targets: string[] = []): StepColumn[] {
	return tableColumns(t, dialect, targets).map((s, i) => ({
		...s,
		declared: t.columns[i].declared ?? s.kind,
		badges: badges(t, t.columns[i])
	}));
}

const plainRows = (t: TableDef) => t.rows.map((cells, id) => ({ id, cells }));

function create(stmt: CreateTableStmt, env: Env): DdlResult {
	const { dialect } = env;
	const existing = env.tables.find((t) => t.name === stmt.table);
	if (existing) {
		if (!stmt.ifNotExists)
			fail(
				dialect === 'postgres'
					? `relation "${stmt.table}" already exists`
					: dialect === 'sqlite'
						? `table ${stmt.table} already exists`
						: `Table '${stmt.table}' already exists`
			);
		const view = { columns: definedColumns(existing, dialect), rows: plainRows(existing) };
		return {
			steps: [
				{
					kind: 'create',
					span: stmt.spans.create,
					view,
					out: view,
					depth: 0,
					ddl: stmt,
					existed: true
				}
			],
			result: { columns: tableColumns(existing, dialect), rows: plainRows(existing) },
			tables: env.tables
		};
	}
	if (stmt.query) return createAs(stmt, stmt.query, env);
	const names = stmt.columns.map((c) => c.name);
	const dup = names.find((n, i) => names.indexOf(n) !== i);
	if (dup)
		fail(
			dialect === 'postgres'
				? `column "${dup}" specified more than once`
				: dialect === 'sqlite'
					? `duplicate column name: ${dup}`
					: `Duplicate column name '${dup}'`
		);
	const pkCols = stmt.columns.filter((c) => c.primaryKey).map((c) => c.name);
	if (pkCols.length + (stmt.primaryKey ? 1 : 0) > 1)
		fail(
			dialect === 'postgres'
				? `multiple primary keys for table "${stmt.table}" are not allowed`
				: dialect === 'sqlite'
					? `table "${stmt.table}" has more than one primary key`
					: 'Multiple primary key defined'
		);
	const primaryKey = stmt.primaryKey ?? pkCols;
	const keyed = [
		...primaryKey,
		...stmt.uniques.flat(),
		...stmt.foreignKeys.flatMap((f) => f.columns)
	];
	const unknown = keyed.find((k) => !names.includes(k));
	if (unknown)
		fail(
			dialect === 'postgres'
				? `column "${unknown}" named in key does not exist`
				: dialect === 'sqlite'
					? `no such column: ${unknown}`
					: `Key column '${unknown}' doesn't exist in table`
		);
	// The table itself, so a column can refer to it (employees.manager_id → employees.id).
	const self: TableDef = {
		name: stmt.table,
		description: { en: '', de: '' },
		primaryKey,
		columns: stmt.columns.map((c) => ({ name: c.name, type: 'int' })),
		rows: [],
		uniques: stmt.uniques
	};
	self.columns = stmt.columns.map((c) => columnDef(c, env, self, primaryKey.includes(c.name)));
	for (const fk of stmt.foreignKeys) {
		const col = self.columns.find((c) => c.name === fk.columns[0])!;
		col.references = reference(fk, env, self);
		if (fk.onDelete) col.onDelete = fk.onDelete;
	}
	if (stmt.checks.length) self.checks = stmt.checks.map((c) => c.text);
	if (stmt.names) self.constraintNames = stmt.names;
	if (!self.uniques?.length) delete self.uniques;
	const view = { columns: definedColumns(self, dialect), rows: [] };
	return {
		steps: [{ kind: 'create', span: stmt.spans.create, view, out: view, depth: 0, ddl: stmt }],
		result: { columns: tableColumns(self, dialect), rows: [] },
		tables: [...env.tables, self]
	};
}

/** The type a column of CREATE TABLE … AS gets, as each dialect writes it. */
function declaredFor(info: ColInfo, dialect: Dialect): string {
	const names: Record<Dialect, Record<ColInfo['type'], string>> = {
		postgres: { int: 'INTEGER', text: 'TEXT', decimal: 'NUMERIC', date: 'DATE', bool: 'BOOLEAN' },
		// SQLite names the affinity (and gives a computed column none; the visualiser can't tell those apart)
		sqlite: { int: 'INT', text: 'TEXT', decimal: 'NUM', date: 'NUM', bool: 'NUM' },
		mysql: { int: 'INT', text: 'TEXT', decimal: 'DECIMAL', date: 'DATE', bool: 'TINYINT(1)' }
	};
	return names[dialect][info.type];
}

/**
 * CREATE TABLE name AS query: the query's steps, then a table with its rows. Columns take their names
 * and types from the result; no constraint is copied.
 */
function createAs(stmt: CreateTableStmt, query: Query, env: Env): DdlResult {
	const { dialect } = env;
	const q = runQuery(query, env, { depth: 0, ctes: new Map() });
	let names = q.result.table.columns.map((c) => c.name);
	const dup = names.find((n, i) => names.indexOf(n) !== i);
	if (dup !== undefined) {
		if (dialect === 'postgres') fail(`column "${dup}" specified more than once`);
		if (dialect === 'mysql') fail(`Duplicate column name '${dup}'`);
		// SQLite numbers repeated names: id, id:1
		const seen = new Map<string, number>();
		names = names.map((n) => {
			const k = seen.get(n) ?? 0;
			seen.set(n, k + 1);
			return k ? `${n}:${k}` : n;
		});
	}
	const columns: ColumnDef[] = names.map((name, i) => {
		const info = q.result.info[i];
		const declared = declaredFor(info, dialect);
		if (info.type !== 'decimal') return { name, type: info.type, declared };
		return info.scale === undefined
			? { name, type: 'decimal', declared, approx: true }
			: { name, type: 'decimal', declared, scale: info.scale };
	});
	const table: TableDef = {
		name: stmt.table,
		description: { en: '', de: '' },
		primaryKey: [],
		columns,
		rows: q.result.table.rows.map((r) => r.cells)
	};
	const view = { columns: definedColumns(table, dialect), rows: plainRows(table) };
	return {
		steps: [
			...q.steps,
			{ kind: 'create', span: stmt.spans.create, view, out: view, depth: 0, ddl: stmt }
		],
		result: { columns: tableColumns(table, dialect), rows: plainRows(table) },
		tables: [...env.tables, table]
	};
}

/** PostgreSQL's name for a column type, as its errors write it. */
function pgTypeName(spec: ColumnSpec): string {
	const names: Record<string, string> = {
		INTEGER: 'integer',
		INT: 'integer',
		SMALLINT: 'smallint',
		BIGINT: 'bigint',
		VARCHAR: 'character varying',
		CHAR: 'character',
		CHARACTER: 'character',
		NUMERIC: 'numeric',
		DECIMAL: 'numeric',
		REAL: 'real',
		DOUBLE: 'double precision',
		FLOAT: 'double precision',
		BOOLEAN: 'boolean',
		BOOL: 'boolean'
	};
	return names[spec.typeName] ?? spec.typeName.toLowerCase();
}

/**
 * Checks the existing rows against a table changed by ALTER TABLE, with the messages the engines use
 * for that (PostgreSQL: "could not create unique index", "… is violated by some row").
 */
function checkExisting(next: TableDef, tables: TableDef[], dialect: Dialect) {
	try {
		checkConstraints(
			next,
			next.rows,
			new Set(next.rows.map((_, i) => i)),
			tables,
			dialect,
			'update'
		);
	} catch (e) {
		if (!(e instanceof TeachError)) throw e;
		const m = e.message;
		if (dialect === 'postgres') {
			const dup = /^duplicate key value violates unique constraint "(.+)"$/.exec(m);
			if (dup) fail(`could not create unique index "${dup[1]}"`);
			const check = /^new row for relation "(.+)" violates check constraint "(.+)"$/.exec(m);
			if (check)
				fail(`check constraint "${check[2]}" of relation "${check[1]}" is violated by some row`);
			const nul =
				/^null value in column "(.+)" of relation "(.+)" violates not-null constraint$/.exec(m);
			if (nul) fail(`column "${nul[1]}" of relation "${nul[2]}" contains null values`);
		}
		if (dialect === 'sqlite' && /^CHECK constraint failed/.test(m)) fail('constraint failed');
		if (dialect === 'mysql') {
			if (/^Column '.+' cannot be null$/.test(m)) fail('Invalid use of NULL value');
		}
		throw e;
	}
}

/** ALTER TABLE … ADD [CONSTRAINT name] PRIMARY KEY | UNIQUE | CHECK | FOREIGN KEY. */
function addConstraint(
	table: TableDef,
	c: TableConstraint,
	name: string | undefined,
	env: Env
): { next: TableDef; columns: string[] } {
	const { dialect } = env;
	// SQLite (3.54) can add a CHECK, nothing else.
	if (dialect === 'sqlite' && c.kind !== 'check')
		syntaxError(
			c.kind === 'primaryKey' ? 'PRIMARY' : c.kind === 'unique' ? 'UNIQUE' : 'FOREIGN',
			dialect
		);
	const cols = c.kind === 'check' ? [] : c.columns;
	const unknown = cols.find((k) => !table.columns.some((x) => x.name === k));
	if (unknown)
		fail(
			dialect === 'postgres'
				? c.kind === 'foreignKey'
					? `column "${unknown}" referenced in foreign key constraint does not exist`
					: `column "${unknown}" named in key does not exist`
				: `Key column '${unknown}' doesn't exist in table`
		);
	const next: TableDef = { ...table, columns: table.columns.map((x) => ({ ...x })) };
	const col = (n: string) => next.columns.find((x) => x.name === n)!;
	if (name) next.constraintNames = { ...table.constraintNames, [constraintKey(c)]: name };
	switch (c.kind) {
		case 'primaryKey':
			if (table.primaryKey.length)
				fail(
					dialect === 'postgres'
						? `multiple primary keys for table "${table.name}" are not allowed`
						: 'Multiple primary key defined'
				);
			next.primaryKey = c.columns;
			for (const k of c.columns) col(k).notNull = true;
			break;
		case 'unique':
			if (c.columns.length === 1) col(c.columns[0]).unique = true;
			else next.uniques = [...(table.uniques ?? []), c.columns];
			break;
		case 'check':
			next.checks = [...(table.checks ?? []), c.text];
			break;
		case 'foreignKey': {
			const fk = col(c.columns[0]);
			fk.references = reference(c.ref, env, table);
			if (c.ref.onDelete) fk.onDelete = c.ref.onDelete;
			break;
		}
	}
	return { next, columns: c.kind === 'check' ? [] : c.columns };
}

/** ALTER COLUMN … TYPE (PostgreSQL) / MODIFY (MySQL): the new column and every value converted. */
function alterType(
	table: TableDef,
	action: Extract<AlterTableStmt['action'], { kind: 'alterType' }>,
	env: Env
): { next: TableDef; view: StepTable } {
	const { dialect } = env;
	if (dialect === 'sqlite')
		syntaxError(action.style === 'modify' ? 'MODIFY' : action.setData ? 'DATA' : 'TYPE', dialect);
	if (action.style === 'modify' && dialect !== 'mysql') syntaxError('MODIFY', dialect);
	if (action.style === 'alter' && dialect === 'mysql')
		syntaxError(env.sql.slice(action.typeSpan.start).trim().replace(/;$/, ''), dialect);
	const ci = table.columns.findIndex((c) => c.name === action.column);
	if (ci < 0)
		fail(
			dialect === 'postgres'
				? `column "${action.column}" of relation "${table.name}" does not exist`
				: `Unknown column '${action.column}' in '${table.name}'`
		);
	const old = table.columns[ci];
	const pk = table.primaryKey.includes(old.name);
	let col: ColumnDef;
	if (action.style === 'alter') {
		// PostgreSQL keeps the column's constraints and default, only the type changes.
		const { notNull, unique, references, onDelete, check, default: dflt } = old;
		col = { name: old.name, ...columnType(action.spec, dialect) };
		Object.assign(
			col,
			Object.fromEntries(
				Object.entries({ notNull, unique, references, onDelete, check, default: dflt }).filter(
					([, v]) => v !== undefined
				)
			)
		);
		// Without USING, only number ↔ number and anything → text convert automatically.
		const numeric = (t: string) => t === 'int' || t === 'decimal';
		const automatic =
			old.type === col.type || col.type === 'text' || (numeric(old.type) && numeric(col.type));
		if (!action.using && !automatic)
			fail(`column "${old.name}" cannot be cast automatically to type ${pgTypeName(action.spec)}`);
	} else {
		// MySQL's MODIFY replaces the whole definition; keys and foreign keys stay.
		if (action.spec.primaryKey && !pk)
			fail("The visualiser can't show MODIFY … PRIMARY KEY yet", 'unsupported');
		col = columnDef(action.spec, env, table, pk);
		if (old.unique) col.unique = true;
		if (old.references) {
			col.references = old.references;
			if (old.onDelete) col.onDelete = old.onDelete;
		}
		if (pk) col.notNull = true;
	}
	// The values to convert: the old ones, or USING's expression per row.
	let values = table.rows.map((r) => r[ci]);
	let infos: ColInfo[] = table.rows.map(() => ({ type: old.type, scale: scaleOf(old) }));
	if (action.using) {
		const sel: SelectStmt = {
			distinct: false,
			items: [{ kind: 'expr', expr: action.using, span: action.typeSpan }],
			from: { table: table.name },
			joins: [],
			groupBy: [],
			groupSpans: [],
			orderBy: [],
			spans: {}
		};
		const r = runSelect(sel, { ...env, cache: new Map() }, { depth: 0, ctes: new Map() });
		values = r.result.table.rows.map((x) => x.cells[0]);
		infos = values.map(() => r.result.info[0]);
	}
	const rows = table.rows.map((r, i) => {
		const cells = [...r];
		try {
			cells[ci] = assign(values[i], infos[i], col, table.name, dialect, i + 1);
		} catch (e) {
			// MySQL reports a value that no longer fits as truncated, not as too long
			if (e instanceof TeachError && dialect === 'mysql' && e.message.startsWith('Data too long'))
				fail(e.message.replace('Data too long', 'Data truncated'));
			throw e;
		}
		return cells;
	});
	const next: TableDef = {
		...table,
		columns: table.columns.map((c, i) => (i === ci ? col : c)),
		rows
	};
	checkExisting(next, env.tables, dialect);
	const view: StepTable = {
		columns: definedColumns(next, dialect, [col.name]),
		rows: rows.map((cells, id): StepRow => {
			const before = table.rows[id];
			return String(before[ci]) === String(cells[ci]) && typeof before[ci] === typeof cells[ci]
				? { id, cells }
				: { id, cells, state: 'changed', before };
		})
	};
	return { next, view };
}

function drop(stmt: DropTableStmt, env: Env): DdlResult {
	const { dialect } = env;
	const table = env.tables.find((t) => t.name === stmt.table);
	const empty: StepTable = { columns: [], rows: [] };
	if (!table) {
		if (!stmt.ifExists)
			fail(
				dialect === 'postgres'
					? `table "${stmt.table}" does not exist`
					: dialect === 'sqlite'
						? `no such table: ${stmt.table}`
						: `Unknown table '${stmt.table}'`
			);
		return {
			steps: [
				{ kind: 'drop', span: stmt.spans.drop, view: empty, out: empty, depth: 0, ddl: stmt }
			],
			result: empty,
			tables: env.tables
		};
	}
	const children = env.tables.filter(
		(t) => t !== table && t.columns.some((c) => c.references?.split('.')[0] === table.name)
	);
	if (children.length) {
		const child = children[0];
		const col = child.columns.find((c) => c.references?.split('.')[0] === table.name)!;
		if (dialect === 'postgres')
			fail(`cannot drop table ${table.name} because other objects depend on it`);
		if (dialect === 'mysql')
			fail(
				`Cannot drop table '${table.name}' referenced by a foreign key constraint '${child.name}_ibfk_1' on table '${child.name}'.`
			);
		// SQLite deletes the rows first, so the foreign keys of the other tables are checked.
		const pi = table.columns.findIndex((c) => c.name === col.references!.split('.')[1]);
		if (table.rows.length && children.some((ch) => ch.rows.length) && pi >= 0)
			checkConstraints(table, [], new Set(), env.tables, dialect, 'delete');
	}
	const view: StepTable = {
		columns: tableColumns(table, dialect),
		rows: table.rows.map((cells, id) => ({ id, cells, state: 'dropped' }))
	};
	return {
		steps: [{ kind: 'drop', span: stmt.spans.drop, view, out: empty, depth: 0, ddl: stmt }],
		result: empty,
		tables: env.tables.filter((t) => t !== table)
	};
}

function alter(stmt: AlterTableStmt, env: Env): DdlResult {
	const { dialect } = env;
	const table =
		env.tables.find((t) => t.name === stmt.table) ?? fail(tableMissing(stmt.table, dialect));
	const action = stmt.action;
	const has = (n: string) => table.columns.some((c) => c.name === n);
	const step = (view: StepTable, next: TableDef, tables: TableDef[]): DdlResult => ({
		steps: [
			{
				kind: 'alter',
				span: stmt.spans.action,
				view,
				out: { columns: tableColumns(next, dialect), rows: plainRows(next) },
				depth: 0,
				ddl: stmt
			}
		],
		result: { columns: tableColumns(next, dialect), rows: plainRows(next) },
		tables
	});
	const replace = (next: TableDef, rename?: [string, string]) =>
		env.tables.map((t) => {
			if (t === table) return next;
			if (!rename) return t;
			return {
				...t,
				columns: t.columns.map((c) =>
					c.references === rename[0] ? { ...c, references: rename[1] } : c
				)
			};
		});

	switch (action.kind) {
		case 'addColumn': {
			const spec = action.column;
			if (has(spec.name))
				fail(
					dialect === 'postgres'
						? `column "${spec.name}" of relation "${table.name}" already exists`
						: dialect === 'sqlite'
							? `duplicate column name: ${spec.name}`
							: `Duplicate column name '${spec.name}'`
				);
			if (spec.auto) unsupported("The visualiser can't show adding a numbered column yet");
			if (spec.primaryKey)
				fail(
					dialect === 'postgres'
						? `multiple primary keys for table "${table.name}" are not allowed`
						: dialect === 'sqlite'
							? 'Cannot add a PRIMARY KEY column'
							: 'Multiple primary key defined'
				);
			if (spec.unique && dialect === 'sqlite') fail('Cannot add a UNIQUE column');
			const col = columnDef(spec, env, table, false);
			let fill: Cell = col.default ?? null;
			if (col.notNull && fill === null) {
				if (dialect === 'sqlite') fail('Cannot add a NOT NULL column with default value NULL');
				if (dialect === 'postgres' && table.rows.length)
					fail(`column "${col.name}" of relation "${table.name}" contains null values`);
				if (dialect === 'mysql') {
					// MySQL fills the type's implicit default
					if (col.type === 'date') unsupported("The visualiser can't show this in MySQL");
					fill = col.type === 'text' ? '' : 0;
				}
			}
			const next: TableDef = {
				...table,
				columns: [...table.columns, col],
				rows: table.rows.map((r) => [...r, fill])
			};
			const all = new Set(next.rows.map((_, i) => i));
			if (col.check) {
				try {
					checkConstraints(next, next.rows, all, env.tables, dialect, 'update');
				} catch (e) {
					// Existing rows that break the new CHECK: worded as a check of the table, not of a new row.
					if (e instanceof TeachError && /check constraint|CHECK constraint/i.test(e.message))
						fail(
							dialect === 'postgres'
								? `check constraint "${table.name}_${col.name}_check" of relation "${table.name}" is violated by some row`
								: dialect === 'sqlite'
									? 'CHECK constraint failed'
									: e.message
						);
					throw e;
				}
			}
			return step(
				{ columns: definedColumns(next, dialect, [col.name]), rows: plainRows(next) },
				next,
				replace(next)
			);
		}
		case 'dropColumn': {
			const name = action.column;
			const ci = table.columns.findIndex((c) => c.name === name);
			if (ci < 0)
				fail(
					dialect === 'postgres'
						? `column "${name}" of relation "${table.name}" does not exist`
						: dialect === 'sqlite'
							? `no such column: "${name}"`
							: `Can't DROP '${name}'; check that column/key exists`
				);
			const col = table.columns[ci];
			const referencing = env.tables.find(
				(t) => t !== table && t.columns.some((c) => c.references === `${table.name}.${name}`)
			);
			if (dialect === 'sqlite') {
				if (table.primaryKey.includes(name)) fail(`cannot drop PRIMARY KEY column: "${name}"`);
				if (col.unique || (table.uniques ?? []).some((u) => u.includes(name)))
					fail(`cannot drop UNIQUE column: "${name}"`);
				if (col.references)
					fail(
						`error in table ${table.name} after drop column: unknown column "${name}" in foreign key definition`
					);
				if (table.columns.length === 1)
					fail(`cannot drop column "${name}": no other columns exist`);
			}
			if (referencing)
				fail(
					dialect === 'postgres'
						? `cannot drop column ${name} of table ${table.name} because other objects depend on it`
						: `Cannot drop column '${name}': needed in a foreign key constraint '${referencing.name}_ibfk_1' of table '${referencing.name}'`
				);
			if (dialect === 'mysql') {
				if (col.references)
					fail(
						`Cannot drop column '${name}': needed in a foreign key constraint '${table.name}_ibfk_1'`
					);
				if (table.columns.length === 1)
					fail("You can't delete all columns with ALTER TABLE; use DROP TABLE instead");
			}
			const next: TableDef = {
				...table,
				columns: table.columns.filter((_, i) => i !== ci),
				rows: table.rows.map((r) => r.filter((_, i) => i !== ci)),
				primaryKey: table.primaryKey.includes(name) ? [] : table.primaryKey,
				uniques: (table.uniques ?? []).filter((u) => !u.includes(name))
			};
			const columns = tableColumns(table, dialect).map((c, i) =>
				i === ci ? { ...c, dropped: true } : c
			);
			return step({ columns, rows: plainRows(table) }, next, replace(next));
		}
		case 'renameColumn': {
			const { from, to } = action;
			if (!has(from))
				fail(
					dialect === 'sqlite'
						? `no such column: "${from}"`
						: dialect === 'postgres'
							? `column "${from}" does not exist`
							: columnMissing(table.name, from, dialect)
				);
			if (has(to))
				fail(
					dialect === 'postgres'
						? `column "${to}" of relation "${table.name}" already exists`
						: dialect === 'sqlite'
							? `error in table ${table.name} after rename: duplicate column name: ${to}`
							: `Duplicate column name '${to}'`
				);
			const word = new RegExp(`\\b${from}\\b`, 'g');
			const next: TableDef = {
				...table,
				columns: table.columns.map((c) => ({
					...c,
					name: c.name === from ? to : c.name,
					check: c.check?.replace(word, to)
				})),
				primaryKey: table.primaryKey.map((k) => (k === from ? to : k)),
				uniques: table.uniques?.map((u) => u.map((k) => (k === from ? to : k))),
				checks: table.checks?.map((c) => c.replace(word, to))
			};
			return step(
				{ columns: tableColumns(next, dialect, [to]), rows: plainRows(next) },
				next,
				replace(next, [`${table.name}.${from}`, `${table.name}.${to}`])
			);
		}
		case 'renameTable': {
			if (env.tables.some((t) => t.name === action.to))
				fail(
					dialect === 'postgres'
						? `relation "${action.to}" already exists`
						: dialect === 'sqlite'
							? `there is already another table or index with this name: ${action.to}`
							: `Table '${action.to}' already exists`
				);
			const next: TableDef = { ...table, name: action.to };
			const tables = env.tables.map((t) =>
				t === table
					? next
					: {
							...t,
							columns: t.columns.map((c) =>
								c.references?.split('.')[0] === table.name
									? { ...c, references: `${action.to}.${c.references.split('.')[1]}` }
									: c
							)
						}
			);
			return step({ columns: tableColumns(next, dialect), rows: plainRows(next) }, next, tables);
		}
		case 'addConstraint': {
			const { next, columns } = addConstraint(table, action.constraint, action.name, env);
			const tables = replace(next);
			checkExisting(next, tables, dialect);
			return step(
				{ columns: definedColumns(next, dialect, columns), rows: plainRows(next) },
				next,
				tables
			);
		}
		case 'alterType': {
			const { next, view } = alterType(table, action, env);
			return step(view, next, replace(next));
		}
	}
}

export function runDdl(stmt: DdlStmt, env: Env): DdlResult {
	if (stmt.kind === 'create') return create(stmt, env);
	if (stmt.kind === 'drop') return drop(stmt, env);
	return alter(stmt, env);
}
