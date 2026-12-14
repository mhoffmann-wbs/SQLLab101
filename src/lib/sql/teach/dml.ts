// INSERT / UPDATE / DELETE in the teaching engine. UPDATE and DELETE find their rows with the SELECT
// machinery (a SELECT * … WHERE … over the target table, so subqueries, verdicts and errors work as
// in a query), then one more step shows the table after the change. The new values are stored as the
// column's type says, and the table's constraints (NOT NULL, primary key, UNIQUE, foreign keys) are
// checked with each dialect's error message.
import type { ColumnDef, TableDef } from '../dataset/types.ts';
import type { Cell, Dialect } from '../types.ts';
import {
	aggregatesIn,
	windowsIn,
	type DeleteStmt,
	type DmlStmt,
	type Expr,
	type InsertStmt,
	type SelectStmt,
	type Span,
	type TableRef,
	type UpdateStmt
} from './ast.ts';
import { roundExact, type ColInfo } from './evaluate.ts';
import {
	KIND,
	fail,
	groupKey,
	runQuery,
	runSelect,
	type Env,
	type Step,
	type StepColumn,
	type StepRow,
	type StepTable
} from './run.ts';

export interface DmlResult {
	steps: Step[];
	/** The table after the change. */
	result: StepTable;
	/** Rows inserted, updated or deleted, as PostgreSQL and SQLite count them. */
	affected: number;
}

const tableMissing = (name: string, dialect: Dialect): string =>
	dialect === 'postgres'
		? `relation "${name}" does not exist`
		: dialect === 'sqlite'
			? `no such table: ${name}`
			: `Table '${name}' doesn't exist`;

const columnMissing = (table: string, column: string, dialect: Dialect): string =>
	dialect === 'postgres'
		? `column "${column}" of relation "${table}" does not exist`
		: dialect === 'sqlite'
			? `table ${table} has no column named ${column}`
			: `Unknown column '${column}' in 'field list'`;

function tableColumns(table: TableDef, dialect: Dialect, targets: string[] = []): StepColumn[] {
	return table.columns.map((c) => ({
		name: c.name,
		kind: KIND[c.type],
		decimals: c.type === 'decimal' && dialect !== 'sqlite' ? 2 : undefined,
		target: targets.includes(c.name) || undefined
	}));
}

/** SQLite: an INTEGER PRIMARY KEY of one column is the rowid and numbers new rows itself. */
function isRowid(table: TableDef, dialect: Dialect): string | undefined {
	if (dialect !== 'sqlite' || table.primaryKey.length !== 1) return undefined;
	const col = table.columns.find((c) => c.name === table.primaryKey[0]);
	return col?.type === 'int' ? col.name : undefined;
}

const isNumeric = (s: string) => /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(s);

/** A value as the column stores it (PostgreSQL/MySQL convert or reject, SQLite keeps most values). */
function assign(
	value: Cell,
	info: ColInfo,
	col: ColumnDef,
	table: string,
	dialect: Dialect,
	row: number
): Cell {
	if (value === null) return null;
	const reject = (pg: string, mysql: string): never =>
		fail(dialect === 'postgres' ? pg : mysql.replace('{v}', String(value)));
	const typeError = (type: string) =>
		`column "${col.name}" is of type ${type} but expression is of type ${info.type === 'decimal' ? 'numeric' : info.type === 'int' ? 'integer' : info.type}`;
	switch (col.type) {
		case 'int':
		case 'decimal': {
			let n: number;
			if (typeof value === 'number') n = value;
			else if (typeof value === 'boolean') {
				if (dialect === 'postgres') fail(typeError(col.type === 'int' ? 'integer' : 'numeric'));
				n = Number(value);
			} else if (isNumeric(value)) {
				if (dialect === 'sqlite') n = Number(value);
				else if (col.type === 'int' && !/^\s*[+-]?\d+\s*$/.test(value) && dialect === 'postgres')
					return fail(`invalid input syntax for type integer: "${value}"`);
				else n = Number(value);
			} else {
				if (dialect === 'sqlite') return value; // stored as text
				return reject(
					`invalid input syntax for type ${col.type === 'int' ? 'integer' : 'numeric'}: "${value}"`,
					`Incorrect ${col.type === 'int' ? 'integer' : 'decimal'} value: '{v}' for column '${col.name}' at row ${row}`
				);
			}
			if (dialect === 'sqlite') return n; // affinity: whole numbers become integers, others stay real
			return col.type === 'int' ? roundExact(n, 0) : roundExact(n, 2);
		}
		case 'text': {
			if (typeof value === 'string') return value;
			if (typeof value === 'boolean')
				return dialect === 'postgres' ? String(value) : value ? '1' : '0';
			if (dialect !== 'sqlite' && info.type === 'decimal' && info.scale !== undefined)
				return value.toFixed(info.scale);
			return String(value);
		}
		case 'date': {
			if (dialect === 'sqlite') return value;
			if (typeof value !== 'string')
				return reject(
					typeError('date'),
					`Incorrect date value: '{v}' for column '${col.name}' at row ${row}`
				);
			const m = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(value);
			const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
			if (!m || !d || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3])
				return reject(
					`invalid input syntax for type date: "${value}"`,
					`Incorrect date value: '{v}' for column '${col.name}' at row ${row}`
				);
			return d.toISOString().slice(0, 10);
		}
		default:
			return value;
	}
}

/** The first constraint the new state breaks, as each dialect reports it. */
function checkConstraints(
	table: TableDef,
	rows: Cell[][],
	touched: Set<number>,
	env: Env,
	kind: DmlStmt['kind']
) {
	const { dialect, tables } = env;
	const name = table.name;
	const idx = (c: string) => table.columns.findIndex((x) => x.name === c);
	// NOT NULL (primary key columns too)
	for (const i of touched) {
		for (const [ci, c] of table.columns.entries()) {
			if (rows[i][ci] !== null) continue;
			if (!c.notNull && !table.primaryKey.includes(c.name)) continue;
			fail(
				dialect === 'postgres'
					? `null value in column "${c.name}" of relation "${name}" violates not-null constraint`
					: dialect === 'sqlite'
						? `NOT NULL constraint failed: ${name}.${c.name}`
						: `Column '${c.name}' cannot be null`
			);
		}
	}
	// primary key and UNIQUE
	const keys: { cols: string[]; pg: string; mysql: string }[] = [
		{ cols: table.primaryKey, pg: `${name}_pkey`, mysql: 'PRIMARY' },
		...table.columns
			.filter((c) => c.unique)
			.map((c) => ({ cols: [c.name], pg: `${name}_${c.name}_key`, mysql: c.name }))
	];
	for (const key of keys) {
		const at = key.cols.map(idx);
		const seen = new Map<string, number>();
		for (const [i, r] of rows.entries()) {
			const vals = at.map((a) => r[a]);
			if (vals.some((v) => v === null)) continue;
			const k = groupKey(vals, dialect);
			if (seen.has(k) && (touched.has(i) || touched.has(seen.get(k)!))) {
				fail(
					dialect === 'postgres'
						? `duplicate key value violates unique constraint "${key.pg}"`
						: dialect === 'sqlite'
							? `UNIQUE constraint failed: ${key.cols.map((c) => `${name}.${c}`).join(', ')}`
							: `Duplicate entry '${vals.join('-')}' for key '${name}.${key.mysql}'`
				);
			}
			seen.set(k, i);
		}
	}
	// foreign keys of this table: every value must exist in the parent
	const stateOf = (t: string) => (t === name ? rows : tables.find((x) => x.name === t)?.rows);
	for (const [ci, c] of table.columns.entries()) {
		if (!c.references || kind === 'delete') continue;
		const [pt, pc] = c.references.split('.');
		const parent = tables.find((x) => x.name === pt);
		const parentRows = stateOf(pt);
		if (!parent || !parentRows) continue;
		const pi = parent.columns.findIndex((x) => x.name === pc);
		const present = new Set(parentRows.map((r) => groupKey([r[pi]], dialect)));
		for (const i of touched) {
			const v = rows[i][ci];
			if (v === null || present.has(groupKey([v], dialect))) continue;
			fail(
				dialect === 'postgres'
					? `insert or update on table "${name}" violates foreign key constraint "${name}_${c.name}_fkey"`
					: dialect === 'sqlite'
						? 'FOREIGN KEY constraint failed'
						: `Cannot add or update a child row: a foreign key constraint fails (${name}.${c.name} → ${pt}.${pc})`
			);
		}
	}
	// foreign keys pointing at this table: no child may lose its parent
	if (kind === 'insert') return;
	for (const child of tables) {
		for (const [ci, c] of child.columns.entries()) {
			if (c.references?.split('.')[0] !== name) continue;
			const pi = idx(c.references.split('.')[1]);
			const present = new Set(rows.map((r) => groupKey([r[pi]], dialect)));
			const childRows = stateOf(child.name)!;
			const orphan = childRows.some(
				(r) => r[ci] !== null && !present.has(groupKey([r[ci]], dialect))
			);
			if (!orphan) continue;
			fail(
				dialect === 'postgres'
					? `update or delete on table "${name}" violates foreign key constraint "${child.name}_${c.name}_fkey" on table "${child.name}"`
					: dialect === 'sqlite'
						? 'FOREIGN KEY constraint failed'
						: `Cannot delete or update a parent row: a foreign key constraint fails (${child.name}.${c.name} → ${name})`
			);
		}
	}
}

function targetTable(ref: TableRef | string, env: Env): TableDef {
	const name = typeof ref === 'string' ? ref : ref.table;
	return env.tables.find((t) => t.name === name) ?? fail(tableMissing(name, env.dialect));
}

/** SELECT *, extra… FROM table WHERE …: finds the rows an UPDATE or DELETE changes. */
function finder(
	ref: TableRef,
	where: Expr | undefined,
	spans: { from: Span; where?: Span },
	extra: SelectStmt['items']
): SelectStmt {
	return {
		distinct: false,
		items: [{ kind: 'star', span: spans.from }, ...extra],
		from: ref,
		joins: [],
		where,
		groupBy: [],
		groupSpans: [],
		orderBy: [],
		spans: { from: spans.from, where: spans.where }
	};
}

function noAggregates(exprs: Expr[], dialect: Dialect, what: 'UPDATE') {
	for (const e of exprs) {
		const agg = aggregatesIn(e)[0];
		if (agg) {
			fail(
				dialect === 'postgres'
					? `aggregate functions are not allowed in ${what}`
					: dialect === 'sqlite'
						? `misuse of aggregate function ${agg.name}()`
						: 'Invalid use of group function'
			);
		}
		if (windowsIn(e)[0]) {
			fail(
				dialect === 'postgres'
					? `window functions are not allowed in ${what}`
					: dialect === 'sqlite'
						? 'misuse of window function'
						: `You cannot use the window function in this context.`
			);
		}
	}
}

/** The FROM and WHERE steps of the finder query (its SELECT step is replaced by the change). */
function finderSteps(steps: Step[], kind: DmlStmt['kind']): Step[] {
	return steps
		.filter((s) => s.depth > 0 || s.kind !== 'select')
		.map((s) => (s.depth === 0 ? { ...s, dml: kind } : s));
}

function update(stmt: UpdateStmt, env: Env): DmlResult {
	const { dialect } = env;
	const table = targetTable(stmt.table, env);
	const seen = new Set<string>();
	const targets = stmt.sets.map((s) => {
		const ci = table.columns.findIndex((c) => c.name === s.column);
		if (ci < 0) {
			fail(
				dialect === 'sqlite'
					? `no such column: ${s.column}`
					: columnMissing(table.name, s.column, dialect)
			);
		}
		if (seen.has(s.column) && dialect === 'postgres')
			fail(`multiple assignments to same column "${s.column}"`);
		seen.add(s.column);
		return ci;
	});
	noAggregates(
		stmt.sets.map((s) => s.expr),
		dialect,
		'UPDATE'
	);
	const sel = finder(
		stmt.table,
		stmt.where,
		{ from: stmt.spans.update, where: stmt.spans.where },
		stmt.sets.map((s, i) => ({ kind: 'expr', expr: s.expr, alias: `set_${i}`, span: s.span }))
	);
	const found = runSelect(sel, env, { depth: 0, ctes: new Map() });
	const width = table.columns.length;
	const rows = table.rows.map((r) => [...r]);
	const changed = new Map<number, Cell[]>();
	let unchanged = 0;
	for (const r of found.result.table.rows) {
		const before = table.rows[r.id];
		const after = [...before];
		stmt.sets.forEach((_, i) => {
			const ci = targets[i];
			after[ci] = assign(
				r.cells[width + i],
				found.result.info[width + i],
				table.columns[ci],
				table.name,
				dialect,
				changed.size + 1
			);
		});
		rows[r.id] = after;
		changed.set(r.id, before);
		if (groupKey(after, 'postgres') === groupKey(before, 'postgres')) unchanged++;
	}
	checkConstraints(table, rows, new Set(changed.keys()), env, 'update');

	const columns = tableColumns(
		table,
		dialect,
		stmt.sets.map((s) => s.column)
	);
	const view: StepRow[] = rows.map((cells, id) =>
		changed.has(id) ? { id, cells, state: 'changed', before: changed.get(id) } : { id, cells }
	);
	const result: StepTable = {
		columns: tableColumns(table, dialect),
		rows: rows.map((cells, id) => ({ id, cells }))
	};
	return {
		steps: [
			...finderSteps(found.steps, 'update'),
			{
				kind: 'update',
				span: stmt.spans.set,
				view: { columns, rows: view },
				out: result,
				depth: 0,
				dml: 'update',
				affected: changed.size,
				unchanged
			}
		],
		result,
		affected: changed.size
	};
}

function del(stmt: DeleteStmt, env: Env): DmlResult {
	const { dialect } = env;
	const table = targetTable(stmt.table, env);
	const sel = finder(
		stmt.table,
		stmt.where,
		{ from: stmt.spans.delete, where: stmt.spans.where },
		[]
	);
	const found = runSelect(sel, env, { depth: 0, ctes: new Map() });
	const gone = new Set(found.result.table.rows.map((r) => r.id));
	const rest = table.rows.flatMap((cells, id) => (gone.has(id) ? [] : [{ id, cells }]));
	checkConstraints(
		table,
		rest.map((r) => r.cells),
		new Set(),
		env,
		'delete'
	);
	const columns = tableColumns(table, dialect);
	const result: StepTable = { columns, rows: rest };
	return {
		steps: [
			...finderSteps(found.steps, 'delete'),
			{
				kind: 'delete',
				span: stmt.spans.delete,
				view: {
					columns,
					rows: table.rows.map((cells, id) =>
						gone.has(id) ? { id, cells, state: 'dropped' } : { id, cells }
					)
				},
				out: result,
				depth: 0,
				dml: 'delete',
				affected: gone.size
			}
		],
		result,
		affected: gone.size
	};
}

function insert(stmt: InsertStmt, env: Env): DmlResult {
	const { dialect } = env;
	const table = targetTable(stmt.table, env);
	const names = stmt.columns.length ? stmt.columns : table.columns.map((c) => c.name);
	const targets = names.map((n) => {
		const ci = table.columns.findIndex((c) => c.name === n);
		return ci >= 0 ? ci : fail(columnMissing(table.name, n, dialect));
	});
	if (dialect === 'postgres') {
		const dup = names.find((n, i) => names.indexOf(n) !== i);
		if (dup) fail(`column "${dup}" specified more than once`);
	}
	// PostgreSQL fills the first columns when there is no column list (the rest get NULL).
	const fits = (got: number) =>
		got === names.length || (dialect === 'postgres' && !stmt.columns.length && got < names.length);
	const widthError = (got: number, row: number) => {
		if (dialect === 'mysql') fail(`Column count doesn't match value count at row ${row}`);
		if (dialect === 'sqlite') {
			fail(
				stmt.columns.length
					? `${got} values for ${names.length} columns`
					: `table ${table.name} has ${names.length} columns but ${got} values were supplied`
			);
		}
		fail(
			got > names.length
				? 'INSERT has more expressions than target columns'
				: 'INSERT has more target columns than expressions'
		);
	};

	// The rows to insert, with the type of each value.
	const steps: Step[] = [];
	const source: { cells: Cell[]; info: ColInfo[] }[] = [];
	if (stmt.query) {
		const q = runQuery(stmt.query, env, { depth: 0, ctes: new Map() });
		steps.push(...q.steps);
		if (!fits(q.result.table.columns.length)) widthError(q.result.table.columns.length, 1);
		for (const r of q.result.table.rows) source.push({ cells: r.cells, info: q.result.info });
	} else {
		const values = stmt.values ?? [];
		if (dialect === 'postgres' && values.some((r) => r.length !== values[0].length))
			fail('VALUES lists must all be the same length');
		for (const [i, row] of values.entries()) {
			if (!fits(row.length)) widthError(row.length, i + 1);
			if (dialect === 'sqlite' && stmt.values!.some((r) => r.length !== row.length))
				fail('all VALUES must have the same number of terms');
			const sel: SelectStmt = {
				distinct: false,
				items: row.map((expr, j) => ({
					kind: 'expr',
					expr,
					alias: `v${j}`,
					span: stmt.spans.values!
				})),
				joins: [],
				groupBy: [],
				groupSpans: [],
				orderBy: [],
				spans: {}
			};
			const r = runSelect(sel, env, { depth: 0, ctes: new Map() });
			steps.push(...r.steps.filter((s) => s.depth > 0));
			source.push({ cells: r.result.table.rows[0].cells, info: r.result.info });
		}
	}

	const rowid = isRowid(table, dialect);
	let nextRowid =
		Math.max(
			0,
			...table.rows.map((r) => Number(r[table.columns.findIndex((c) => c.name === rowid)]) || 0)
		) + 1;
	const added = source.map((s, n) => {
		const cells: Cell[] = table.columns.map(() => null);
		targets.forEach((ci, j) => {
			if (j >= s.cells.length) return;
			cells[ci] = assign(s.cells[j], s.info[j], table.columns[ci], table.name, dialect, n + 1);
		});
		if (rowid) {
			const ri = table.columns.findIndex((c) => c.name === rowid);
			if (cells[ri] === null) cells[ri] = nextRowid;
			nextRowid = Math.max(nextRowid, Number(cells[ri]) + 1);
		}
		return cells;
	});
	const all = [...table.rows, ...added];
	const first = table.rows.length;
	checkConstraints(table, all, new Set(added.map((_, i) => first + i)), env, 'insert');

	const columns = tableColumns(table, dialect, names);
	const newRows: StepRow[] = added.map((cells, i) => ({ id: first + i, cells }));
	const result: StepTable = {
		columns: tableColumns(table, dialect),
		rows: all.map((cells, id) => ({ id, cells }))
	};
	if (stmt.values) {
		steps.push({
			kind: 'values',
			span: stmt.spans.values,
			view: { columns, rows: newRows },
			out: { columns, rows: newRows },
			depth: 0,
			dml: 'insert'
		});
	}
	steps.push({
		kind: 'insert',
		span: stmt.spans.insert,
		view: {
			columns: tableColumns(table, dialect),
			rows: [
				...table.rows.map((cells, id) => ({ id, cells })),
				...newRows.map((r) => ({ ...r, state: 'added' as const }))
			]
		},
		out: result,
		depth: 0,
		dml: 'insert',
		affected: added.length
	});
	return { steps, result, affected: added.length };
}

export function runDml(stmt: DmlStmt, env: Env): DmlResult {
	if (stmt.kind !== 'insert' && stmt.bareAlias && env.dialect === 'sqlite')
		fail(`near "${stmt.table.alias}": syntax error`);
	if (stmt.kind === 'insert') return insert(stmt, env);
	if (stmt.kind === 'update') return update(stmt, env);
	return del(stmt, env);
}
