// INSERT / UPDATE / DELETE in the teaching engine. UPDATE and DELETE find their rows with the SELECT
// machinery (a SELECT * … WHERE … over the target table, so subqueries, verdicts and errors work as
// in a query), then one more step shows the table after the change. The new values are stored as the
// column's type says, and the table's constraints (NOT NULL, primary key, UNIQUE, CHECK, foreign keys
// with ON DELETE CASCADE / SET NULL) are checked with each dialect's error message. An INSERT with
// ON CONFLICT / ON DUPLICATE KEY (an upsert) gets a 'conflict' step that decides per new row; RETURNING
// is one more step, a SELECT over the rows the statement inserted, changed or deleted.
import { scaleOf, type ColumnDef, type TableDef } from '../dataset/types.ts';
import type { Cell, Dialect } from '../types.ts';
import {
	aggregatesIn,
	windowsIn,
	columnsIn,
	type DeleteStmt,
	type DmlStmt,
	type Expr,
	type InsertStmt,
	type Join,
	type OnConflict,
	type SelectStmt,
	type Span,
	type TableRef,
	type UpdateStmt
} from './ast.ts';
import { evaluate, roundExact, truth, type ColInfo } from './evaluate.ts';
import { parse } from './parser.ts';
import {
	KIND,
	fail,
	groupKey,
	runQuery,
	runSelect,
	type Env,
	type Scope,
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
	/** Every table after the change (ON DELETE CASCADE / SET NULL change other tables too). */
	tables: TableDef[];
	/** RETURNING: the rows handed back. */
	returned?: StepTable;
}

export const syntaxError = (word: string, dialect: Dialect): never =>
	fail(
		dialect === 'postgres'
			? `syntax error at or near "${word}"`
			: dialect === 'sqlite'
				? `near "${word}": syntax error`
				: `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${word}'`
	);

export const tableMissing = (name: string, dialect: Dialect): string =>
	dialect === 'postgres'
		? `relation "${name}" does not exist`
		: dialect === 'sqlite'
			? `no such table: ${name}`
			: `Table '${name}' doesn't exist`;

export const columnMissing = (table: string, column: string, dialect: Dialect): string =>
	dialect === 'postgres'
		? `column "${column}" of relation "${table}" does not exist`
		: dialect === 'sqlite'
			? `table ${table} has no column named ${column}`
			: `Unknown column '${column}' in 'field list'`;

export function tableColumns(
	table: TableDef,
	dialect: Dialect,
	targets: string[] = []
): StepColumn[] {
	return table.columns.map((c) => ({
		name: c.name,
		kind: KIND[c.type],
		decimals: dialect !== 'sqlite' ? scaleOf(c) : undefined,
		target: targets.includes(c.name) || undefined
	}));
}

/**
 * SQLite: a one-column primary key declared exactly INTEGER is the rowid and numbers new rows
 * itself (INT PRIMARY KEY is not).
 */
function isRowid(table: TableDef, dialect: Dialect): boolean {
	if (dialect !== 'sqlite' || table.primaryKey.length !== 1) return false;
	const col = table.columns.find((c) => c.name === table.primaryKey[0]);
	return col?.type === 'int' && (col.declared ?? 'INTEGER') === 'INTEGER';
}

/** Columns a new row gets a number for when they are left out (or NULL, outside PostgreSQL). */
function autoColumns(table: TableDef, dialect: Dialect): number[] {
	return table.columns.flatMap((c, i) =>
		c.auto || (isRowid(table, dialect) && c.name === table.primaryKey[0]) ? [i] : []
	);
}

/** Does the column reject NULL? Primary keys do; in SQLite only the dataset's (they are rowids). */
function rejectsNull(table: TableDef, c: ColumnDef, dialect: Dialect): boolean {
	if (c.notNull) return true;
	if (!table.primaryKey.includes(c.name)) return false;
	return dialect !== 'sqlite' || c.declared === undefined;
}

const isNumeric = (s: string) => /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(s);

/** A value as the column stores it (PostgreSQL/MySQL convert or reject, SQLite keeps most values). */
export function assign(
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
			const scale = col.type === 'int' ? 0 : scaleOf(col);
			const r = scale === undefined ? n : roundExact(n, scale);
			// NUMERIC(p, s): at most p - s digits before the point
			const p = col.precision;
			if (p !== undefined && Math.abs(r) >= 10 ** (p - (scale ?? 0)))
				reject(
					'numeric field overflow',
					`Out of range value for column '${col.name}' at row ${row}`
				);
			return r;
		}
		case 'text': {
			let text: string;
			if (typeof value === 'string') text = value;
			else if (typeof value === 'boolean')
				text = dialect === 'postgres' ? String(value) : value ? '1' : '0';
			else if (dialect !== 'sqlite' && info.type === 'decimal' && info.scale !== undefined)
				text = value.toFixed(info.scale);
			else text = String(value);
			const fixed = col.declared?.startsWith('CHAR') ?? false;
			if (dialect !== 'sqlite' && col.length !== undefined && [...text].length > col.length) {
				reject(
					`value too long for type character${fixed ? '' : ' varying'}(${col.length})`,
					`Data too long for column '${col.name}' at row ${row}`
				);
			}
			// CHAR(n) pads with spaces in PostgreSQL (its LENGTH() ignores them; the visualiser doesn't)
			if (dialect === 'postgres' && fixed) text = text.padEnd(col.length ?? 1);
			return text;
		}
		case 'bool': {
			if (dialect !== 'postgres') return typeof value === 'boolean' ? Number(value) : value;
			if (typeof value === 'boolean') return value;
			if (typeof value === 'number') return fail(typeError('boolean'));
			const v = value.trim().toLowerCase();
			if (['t', 'true', 'y', 'yes', 'on', '1'].includes(v)) return true;
			if (['f', 'false', 'n', 'no', 'off', '0'].includes(v)) return false;
			return fail(`invalid input syntax for type boolean: "${value}"`);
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

/**
 * The CHECK constraints of a table: the expression's text and each dialect's name for it (SQLite
 * reports a named constraint by its name, an unnamed one by its text). PostgreSQL names an unnamed
 * check after its column if it uses exactly one (books_price_check), else books_check, and numbers
 * repeats (books_check1).
 */
function checksOf(table: TableDef): { text: string; pg: string; mysql: string; sqlite: string }[] {
	const names = table.constraintNames ?? {};
	const used = new Set<string>();
	const unique = (base: string) => {
		let name = base;
		for (let i = 1; used.has(name); i++) name = `${base}${i}`;
		used.add(name);
		return name;
	};
	const list: { text: string; pg: string; named?: string }[] = table.columns
		.filter((c) => c.check)
		.map((c) => ({ text: c.check!, pg: unique(`${table.name}_${c.name}_check`) }));
	for (const text of table.checks ?? []) {
		const named = names[`check:${text}`];
		const item = parse(`SELECT ${text}`).selects[0].items[0];
		const cols = new Set(item.kind === 'expr' ? columnsIn(item.expr).map((c) => c.name) : []);
		const base = cols.size === 1 ? `${table.name}_${[...cols][0]}_check` : `${table.name}_check`;
		list.push({ text, pg: named ?? unique(base), named });
	}
	return list.map((c, i) => ({
		...c,
		mysql: c.named ?? `${table.name}_chk_${i + 1}`,
		sqlite: c.named ?? c.text
	}));
}

/** TRUE, FALSE or NULL for a CHECK expression on one row of the table. */
function checkRow(text: string, table: TableDef, row: Cell[], dialect: Dialect): boolean | null {
	const item = parse(`SELECT ${text}`).selects[0].items[0];
	if (item.kind !== 'expr') return true;
	return truth(
		evaluate(item.expr, {
			dialect,
			lookup: (t, name) => {
				const i = table.columns.findIndex((c) => c.name === name);
				if (i < 0 || (t !== undefined && t !== table.name))
					fail(
						dialect === 'postgres'
							? `column "${name}" does not exist`
							: dialect === 'sqlite'
								? `no such column: ${name}`
								: `Unknown column '${name}' in 'check constraint'`
					);
				const c = table.columns[i];
				return { value: row[i], type: c.type, scale: scaleOf(c) };
			}
		})
	);
}

/** The primary key and the UNIQUE keys of a table, with each dialect's constraint name. */
function keysOf(table: TableDef): { cols: string[]; pg: string; mysql: string }[] {
	const name = table.name;
	const names = table.constraintNames ?? {};
	const unique = (cols: string[]) => {
		const named = names[`unique:${cols.join(',')}`];
		return { cols, pg: named ?? `${name}_${cols.join('_')}_key`, mysql: named ?? cols[0] };
	};
	return [
		...(table.primaryKey.length
			? [{ cols: table.primaryKey, pg: names.pk ?? `${name}_pkey`, mysql: 'PRIMARY' }]
			: []),
		...table.columns.filter((c) => c.unique).map((c) => unique([c.name])),
		...(table.uniques ?? []).map(unique)
	];
}

/** The first constraint the new state breaks, as each dialect reports it. */
export function checkConstraints(
	table: TableDef,
	rows: Cell[][],
	touched: Set<number>,
	tables: TableDef[],
	dialect: Dialect,
	kind: DmlStmt['kind']
) {
	const name = table.name;
	const idx = (c: string) => table.columns.findIndex((x) => x.name === c);
	// NOT NULL (primary key columns too)
	for (const i of touched) {
		for (const [ci, c] of table.columns.entries()) {
			if (rows[i][ci] !== null || !rejectsNull(table, c, dialect)) continue;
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
	for (const key of keysOf(table)) {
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
	// CHECK: FALSE fails, TRUE and NULL pass
	for (const c of checksOf(table)) {
		for (const i of touched) {
			if (checkRow(c.text, table, rows[i], dialect) !== false) continue;
			fail(
				dialect === 'postgres'
					? `new row for relation "${name}" violates check constraint "${c.pg}"`
					: dialect === 'sqlite'
						? `CHECK constraint failed: ${c.sqlite}`
						: `Check constraint '${c.mysql}' is violated.`
			);
		}
	}
	// foreign keys of this table: every value must exist in the parent
	const stateOf = (t: string) => (t === name ? rows : tables.find((x) => x.name === t)?.rows);
	for (const [ci, c] of table.columns.entries()) {
		if (!c.references || kind === 'delete') continue;
		const [pt, pc] = c.references.split('.');
		const parent = pt === name ? table : tables.find((x) => x.name === pt);
		const parentRows = stateOf(pt);
		if (!parent || !parentRows) {
			if (dialect === 'sqlite') fail(`no such table: main.${pt}`);
			continue;
		}
		const pi = parent.columns.findIndex((x) => x.name === pc);
		const present = new Set(parentRows.map((r) => groupKey([r[pi]], dialect)));
		for (const i of touched) {
			const v = rows[i][ci];
			if (v === null || present.has(groupKey([v], dialect))) continue;
			fail(
				dialect === 'postgres'
					? `insert or update on table "${name}" violates foreign key constraint "${table.constraintNames?.[`fk:${c.name}`] ?? `${name}_${c.name}_fkey`}"`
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
					? `update or delete on table "${name}" violates foreign key constraint "${child.constraintNames?.[`fk:${c.name}`] ?? `${child.name}_${c.name}_fkey`}" on table "${child.name}"`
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

/**
 * SELECT target.*, extra… FROM table [JOIN …] WHERE …: finds the rows an UPDATE or DELETE changes.
 * `joins`: the other tables of UPDATE … FROM / UPDATE … JOIN.
 */
function finder(
	ref: TableRef,
	where: Expr | undefined,
	spans: { from: Span; where?: Span },
	extra: SelectStmt['items'],
	joins: Join[] = []
): SelectStmt {
	return {
		distinct: false,
		items: [
			{
				kind: 'star',
				table: joins.length ? (ref.alias ?? ref.table) : undefined,
				span: spans.from
			},
			...extra
		],
		from: ref,
		joins,
		where,
		groupBy: [],
		groupSpans: [],
		orderBy: [],
		spans: { from: spans.from, where: spans.where }
	};
}

function noAggregates(exprs: Expr[], env: Env, what: 'UPDATE' | 'RETURNING') {
	const { dialect } = env;
	for (const e of exprs) {
		const agg = aggregatesIn(e)[0];
		if (agg) {
			fail(
				dialect === 'postgres'
					? `aggregate functions are not allowed in ${what}`
					: dialect === 'sqlite'
						? `misuse of aggregate function ${env.sql.slice(agg.span.start).match(/^\w+/)?.[0] ?? agg.name}()`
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
		.map((s) =>
			s.depth === 0
				? { ...s, dml: kind, view: withoutRowPos(s.view), out: withoutRowPos(s.out) }
				: s
		);
}

/**
 * UPDATE … FROM / JOIN: a hidden last column of the target table holding each row's position, so a
 * joined row leads back to the row it changes. The steps never show it.
 */
const ROWPOS = '\u0000row';

function withoutRowPos(t: StepTable): StepTable {
	const i = t.columns.findIndex((c) => c.name === ROWPOS);
	if (i < 0) return t;
	return {
		columns: t.columns.filter((_, k) => k !== i),
		rows: t.rows.map((r) => ({ ...r, cells: r.cells.filter((_, k) => k !== i) }))
	};
}

/** Names of the temporary one-table relations RETURNING and DO UPDATE SET are evaluated over. */
const RETURNED = '\u0000returned';
const CONFLICTING = '\u0000conflicting';

/** A SELECT of `items` (and an optional WHERE) over a stand-in table with the given rows. */
function overRows(
	items: SelectStmt['items'],
	where: Expr | undefined,
	table: TableDef,
	rows: Cell[][],
	alias: string,
	stand: string,
	env: Env,
	base: TableDef[],
	outer?: Scope['outer']
) {
	const sel: SelectStmt = {
		distinct: false,
		items,
		from: { table: stand, alias },
		joins: [],
		where,
		groupBy: [],
		groupSpans: [],
		orderBy: [],
		spans: {}
	};
	return runSelect(
		sel,
		{ ...env, tables: [...base, { ...table, name: stand, rows }], cache: new Map() },
		{ depth: 0, ctes: new Map(), outer }
	);
}

/**
 * RETURNING: its items over the rows the statement inserted or changed (new values) or deleted (old
 * values). Subqueries in it see the tables before the statement in PostgreSQL, after it in SQLite.
 */
function returningStep(
	stmt: DmlStmt,
	table: TableDef,
	rows: Cell[][],
	before: TableDef[],
	after: TableDef[],
	env: Env
): { step: Step; returned: StepTable } | undefined {
	const r = stmt.returning;
	if (!r) return undefined;
	const { dialect } = env;
	noAggregates(
		r.items.flatMap((i) => (i.kind === 'expr' ? [i.expr] : [])),
		env,
		'RETURNING'
	);
	const alias =
		stmt.kind === 'insert' ? (stmt.alias ?? table.name) : (stmt.table.alias ?? table.name);
	const res = overRows(
		r.items,
		undefined,
		table,
		rows,
		alias,
		RETURNED,
		env,
		dialect === 'sqlite' ? after : before
	);
	const returned = res.result.table;
	return {
		step: {
			kind: 'returning',
			span: r.span,
			view: returned,
			out: returned,
			depth: 0,
			dml: stmt.kind,
			affected: returned.rows.length
		},
		returned
	};
}

/** Adds the RETURNING step (if any) to a result. */
function withReturning(
	res: DmlResult,
	stmt: DmlStmt,
	table: TableDef,
	rows: Cell[][],
	env: Env
): DmlResult {
	const r = returningStep(stmt, table, rows, env.tables, res.tables, env);
	return r ? { ...res, steps: [...res.steps, r.step], returned: r.returned } : res;
}

function update(stmt: UpdateStmt, env: Env): DmlResult {
	const { dialect } = env;
	const table = targetTable(stmt.table, env);
	const joined = stmt.joins.length > 0;
	if (joined) {
		// UPDATE … FROM in PostgreSQL / SQLite, UPDATE … JOIN (or a comma) in MySQL
		const rest = env.sql.slice(stmt.joins[0].span.start);
		if (stmt.joinStyle === 'from' && dialect === 'mysql')
			syntaxError(rest.trim().replace(/;$/, ''), dialect);
		if (stmt.joinStyle === 'join' && dialect !== 'mysql')
			syntaxError(rest.trim().match(/^(,|\w+)/)?.[0] ?? rest, dialect);
		if (stmt.returning)
			fail("The visualiser can't show RETURNING with UPDATE … FROM yet", 'unsupported');
	}
	const self = stmt.table.alias ?? table.name;
	for (const s of stmt.sets) {
		if (s.table === undefined) continue;
		// PostgreSQL reads SET t.col as a field of a column t; SQLite allows no qualifier at all.
		if (dialect === 'postgres') fail(columnMissing(table.name, s.table, dialect));
		if (dialect === 'sqlite') syntaxError('.', dialect);
		if (s.table !== self) {
			if (joined && stmt.joins.some((j) => (j.alias ?? j.table) === s.table))
				fail("The visualiser can't show an UPDATE that changes several tables", 'unsupported');
			fail(`Unknown column '${s.table}.${s.column}' in 'field list'`);
		}
	}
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
		env,
		'UPDATE'
	);
	const sel = finder(
		stmt.table,
		stmt.where,
		{ from: stmt.spans.update, where: stmt.spans.where },
		stmt.sets.map((s, i) => ({ kind: 'expr', expr: s.expr, alias: `set_${i}`, span: s.span })),
		stmt.joins
	);
	// With joins a target row can appear several times (or under a new id): the hidden ROWPOS column
	// says which row it is.
	const findEnv: Env = joined
		? {
				...env,
				cache: new Map(),
				tables: env.tables.map((t) =>
					t === table
						? {
								...t,
								columns: [...t.columns, { name: ROWPOS, type: 'int' }],
								rows: t.rows.map((r, i) => [...r, i])
							}
						: t
				)
			}
		: env;
	const found = runSelect(sel, findEnv, { depth: 0, ctes: new Map() });
	const width = table.columns.length;
	const first = joined ? width + 1 : width;
	const rows = table.rows.map((r) => [...r]);
	const changed = new Map<number, Cell[]>();
	const order: number[] = [];
	const ambiguous = new Set<number>();
	let unchanged = 0;
	for (const r of found.result.table.rows) {
		const pos = joined ? Number(r.cells[width]) : r.id;
		// Several matching rows: the engines take one of them (unspecified which); here the first.
		if (changed.has(pos)) {
			ambiguous.add(pos);
			continue;
		}
		const before = table.rows[pos];
		const after = [...before];
		stmt.sets.forEach((_, i) => {
			const ci = targets[i];
			after[ci] = assign(
				r.cells[first + i],
				found.result.info[first + i],
				table.columns[ci],
				table.name,
				dialect,
				changed.size + 1
			);
		});
		rows[pos] = after;
		changed.set(pos, before);
		order.push(pos);
		if (groupKey(after, 'postgres') === groupKey(before, 'postgres')) unchanged++;
	}
	checkConstraints(table, rows, new Set(changed.keys()), env.tables, dialect, 'update');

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
	const res: DmlResult = {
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
				unchanged,
				ambiguous: ambiguous.size || undefined
			}
		],
		result,
		affected: changed.size,
		tables: env.tables.map((t) => (t === table ? { ...t, rows } : t))
	};
	return withReturning(
		res,
		stmt,
		table,
		order.map((pos) => rows[pos]),
		env
	);
}

/**
 * ON DELETE CASCADE / SET NULL: removes or clears the rows of other tables (and of the table itself)
 * that pointed to deleted rows, until nothing changes. Returns the new rows per table and, per
 * table, which row ids went and which got NULL.
 */
function cascade(
	tables: TableDef[],
	start: TableDef,
	gone: Set<number>,
	dialect: Dialect
): {
	rows: Map<string, Cell[][]>;
	gone: Map<string, Set<number>>;
	nulled: Map<string, Set<number>>;
} {
	const rows = new Map(tables.map((t) => [t.name, t.rows.map((r) => [...r])]));
	const goneBy = new Map<string, Set<number>>([[start.name, new Set(gone)]]);
	const nulled = new Map<string, Set<number>>();
	const alive = (t: string) => {
		const g = goneBy.get(t);
		return (rows.get(t) ?? []).flatMap((r, i) => (g?.has(i) ? [] : [r]));
	};
	for (let changed = true; changed;) {
		changed = false;
		for (const child of tables) {
			for (const [ci, c] of child.columns.entries()) {
				if (!c.references || !c.onDelete) continue;
				const [pt, pc] = c.references.split('.');
				const parent = tables.find((t) => t.name === pt);
				if (!parent) continue;
				const pi = parent.columns.findIndex((x) => x.name === pc);
				const present = new Set(alive(pt).map((r) => groupKey([r[pi]], dialect)));
				const g = goneBy.get(child.name) ?? new Set<number>();
				rows.get(child.name)!.forEach((r, i) => {
					if (g.has(i) || r[ci] === null || present.has(groupKey([r[ci]], dialect))) return;
					changed = true;
					if (c.onDelete === 'cascade') g.add(i);
					else {
						r[ci] = null;
						nulled.set(child.name, (nulled.get(child.name) ?? new Set()).add(i));
					}
				});
				goneBy.set(child.name, g);
			}
		}
	}
	return { rows, gone: goneBy, nulled };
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
	const effect = cascade(
		env.tables,
		table,
		new Set(found.result.table.rows.map((r) => r.id)),
		dialect
	);
	const gone = effect.gone.get(table.name)!;
	// The tables after the delete; the check then refuses what no ON DELETE action took care of.
	const after = env.tables.map((t) => {
		const g = effect.gone.get(t.name);
		const r = effect.rows.get(t.name)!;
		return { ...t, rows: r.filter((_, i) => !g?.has(i)) };
	});
	for (const t of after) {
		const touched = new Set<number>();
		if (effect.nulled.has(t.name)) {
			const g = effect.gone.get(t.name);
			let k = 0;
			effect.rows.get(t.name)!.forEach((_, i) => {
				if (g?.has(i)) return;
				if (effect.nulled.get(t.name)!.has(i)) touched.add(k);
				k++;
			});
		}
		if (t.name === table.name || touched.size || effect.gone.get(t.name)?.size)
			checkConstraints(t, t.rows, touched, after, dialect, 'delete');
	}
	const columns = tableColumns(table, dialect);
	const rest = table.rows.flatMap((_, id) =>
		gone.has(id) ? [] : [{ id, cells: effect.rows.get(table.name)![id] }]
	);
	const result: StepTable = { columns, rows: rest };
	const steps: Step[] = [
		...finderSteps(found.steps, 'delete'),
		{
			kind: 'delete',
			span: stmt.spans.delete,
			view: {
				columns,
				rows: table.rows.map((cells, id) =>
					gone.has(id) && !found.result.table.rows.some((r) => r.id === id)
						? { id, cells, state: 'dropped', cascaded: true }
						: gone.has(id)
							? { id, cells, state: 'dropped' }
							: { id, cells }
				)
			},
			out: result,
			depth: 0,
			dml: 'delete',
			affected: found.result.table.rows.length
		}
	];
	// One step per other table that ON DELETE changed.
	for (const t of env.tables) {
		if (t.name === table.name) continue;
		const g = effect.gone.get(t.name);
		const n = effect.nulled.get(t.name);
		if (!g?.size && !n?.size) continue;
		const cols = tableColumns(
			t,
			dialect,
			n?.size ? t.columns.filter((c) => c.onDelete === 'set null').map((c) => c.name) : []
		);
		steps.push({
			kind: 'cascade',
			view: {
				columns: cols,
				rows: t.rows.map((cells, id) =>
					g?.has(id)
						? { id, cells, state: 'dropped', cascaded: true }
						: n?.has(id)
							? { id, cells: effect.rows.get(t.name)![id], state: 'changed', before: cells }
							: { id, cells }
				)
			},
			out: {
				columns: tableColumns(t, dialect),
				rows: t.rows.flatMap((_, id) =>
					g?.has(id) ? [] : [{ id, cells: effect.rows.get(t.name)![id] }]
				)
			},
			depth: 0,
			dml: 'delete',
			cascade: { table: t.name, deleted: g?.size ?? 0, nulled: n?.size ?? 0 }
		});
	}
	return withReturning(
		{ steps, result, affected: found.result.table.rows.length, tables: after },
		stmt,
		table,
		found.result.table.rows.map((r) => table.rows[r.id]),
		env
	);
}

/** How an upsert's key is shown: id = 3, (a, b) = (1, 'x'). */
function keyText(cols: string[], vals: Cell[]): string {
	const v = vals.map((x) => (typeof x === 'string' ? `'${x}'` : String(x)));
	return cols.length === 1 ? `${cols[0]} = ${v[0]}` : `(${cols.join(', ')}) = (${v.join(', ')})`;
}

/** The keys an upsert checks: the one ON CONFLICT (…) names, or every key. */
function conflictKeys(c: OnConflict, table: TableDef, dialect: Dialect): string[][] {
	const keys = keysOf(table).map((k) => k.cols);
	if (!c.target.length) {
		if (c.action === 'update' && dialect === 'postgres')
			fail('ON CONFLICT DO UPDATE requires inference specification or constraint name');
		return keys;
	}
	for (const col of c.target) {
		if (!table.columns.some((x) => x.name === col))
			fail(dialect === 'postgres' ? `column "${col}" does not exist` : `no such column: ${col}`);
	}
	const key = keys.find(
		(k) => k.length === new Set(c.target).size && k.every((x) => c.target.includes(x))
	);
	return key
		? [key]
		: fail(
				dialect === 'postgres'
					? 'there is no unique or exclusion constraint matching the ON CONFLICT specification'
					: 'ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint'
			);
}

/** What an upsert did with one new row. */
export interface UpsertOutcome {
	/** insert: the key was free; update / skip: it was taken; keep: taken, but DO UPDATE … WHERE was not TRUE. */
	action: 'insert' | 'update' | 'skip' | 'keep';
	/** The taken key, e.g. id = 3. */
	key?: string;
}

function insert(stmt: InsertStmt, env: Env): DmlResult {
	const { dialect } = env;
	const table = targetTable(stmt.table, env);
	const c = stmt.conflict;
	if (dialect === 'mysql' && stmt.alias) syntaxError(`AS ${stmt.alias}`, dialect);
	if (dialect !== 'mysql' && stmt.rowAlias) syntaxError('AS', dialect);
	if (c?.style === 'duplicateKey' && dialect !== 'mysql') syntaxError('DUPLICATE', dialect);
	// INSERT IGNORE skips rows whose key is taken. (MySQL also turns other errors into warnings;
	// the visualiser still reports those as errors.)
	if (c?.style === 'ignore' && dialect !== 'mysql') syntaxError('IGNORE', dialect);
	if (c?.style === 'conflict' && dialect === 'mysql')
		syntaxError(env.sql.slice(c.span.start, c.span.end).trim(), dialect);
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

	// SQLite has no DEFAULT inside VALUES, MySQL no DEFAULT VALUES.
	if (dialect === 'sqlite' && stmt.values?.some((r) => r.some((e) => e.kind === 'default')))
		syntaxError('DEFAULT', dialect);
	if (dialect === 'mysql' && stmt.defaultValues) syntaxError('DEFAULT VALUES', dialect);

	// The rows to insert, with the type of each value; `defaults`: positions written as DEFAULT.
	const steps: Step[] = [];
	const source: { cells: Cell[]; info: ColInfo[]; defaults?: Set<number> }[] = [];
	if (stmt.defaultValues) source.push({ cells: [], info: [] });
	else if (stmt.query) {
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
					expr: expr.kind === 'default' ? { kind: 'literal', value: null } : expr,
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
			const defaults = new Set(row.flatMap((e, j) => (e.kind === 'default' ? [j] : [])));
			source.push({ cells: r.result.table.rows[0].cells, info: r.result.info, defaults });
		}
	}

	// ON CONFLICT / ON DUPLICATE KEY: which keys, and what DO UPDATE SET writes.
	const keys = c ? conflictKeys(c, table, dialect) : [];
	const setTargets = (c?.sets ?? []).map((s) => {
		const ci = table.columns.findIndex((x) => x.name === s.column);
		return ci >= 0
			? ci
			: fail(
					dialect === 'sqlite'
						? `no such column: ${s.column}`
						: columnMissing(table.name, s.column, dialect)
				);
	});
	if (c?.action === 'update') {
		const exprs = [...c.sets.map((s) => s.expr), ...(c.where ? [c.where] : [])];
		noAggregates(exprs, env, 'UPDATE');
		// PostgreSQL: a bare column could be the table's or excluded's (SQLite and MySQL take the table's).
		if (dialect === 'postgres') {
			const bare = exprs
				.flatMap(columnsIn)
				.find((x) => x.table === undefined && table.columns.some((col) => col.name === x.name));
			if (bare) fail(`column reference "${bare.name}" is ambiguous`);
		}
	}
	const excludedName = c?.style === 'duplicateKey' ? stmt.rowAlias : 'excluded';
	/** DO UPDATE SET over the existing row (with the new row as `excluded`); undefined if WHERE isn't TRUE. */
	function conflictUpdate(existing: Cell[], excluded: Cell[], n: number): Cell[] | undefined {
		const r = overRows(
			c!.sets.map((s, i) => ({ kind: 'expr', expr: s.expr, alias: `set_${i}`, span: s.span })),
			c!.where,
			table,
			[existing],
			stmt.alias ?? table.name,
			CONFLICTING,
			env,
			env.tables,
			(t, name) => {
				if (t === undefined || t !== excludedName) return undefined;
				const col = table.columns.find((x) => x.name === name);
				if (!col) return undefined;
				return { value: excluded[table.columns.indexOf(col)], type: col.type, scale: scaleOf(col) };
			}
		);
		const row = r.result.table.rows[0];
		if (!row) return undefined;
		const after = [...existing];
		setTargets.forEach((ci, i) => {
			after[ci] = assign(row.cells[i], r.result.info[i], table.columns[ci], table.name, dialect, n);
		});
		return after;
	}

	// Auto-numbered columns: PostgreSQL counts with its own sequence, the others take max + 1.
	const autos = autoColumns(table, dialect);
	const counters = new Map(
		autos.map((ci) => [
			ci,
			dialect === 'postgres'
				? (table.columns[ci].nextValue ?? 1)
				: Math.max(0, ...table.rows.map((r) => Number(r[ci]) || 0)) + 1
		])
	);
	const first = table.rows.length;
	const all = table.rows.map((r) => [...r]);
	/** The new rows as the table would store them (an upsert may not insert all of them). */
	const proposed: Cell[][] = [];
	const outcomes: UpsertOutcome[] = [];
	/** Position in `all` → the row's id in the steps (an inserted row keeps its id from VALUES). */
	const insertedIds = new Map<number, number>();
	/** Rows an upsert updated: their values before. */
	const before = new Map<number, Cell[]>();
	const touched = new Set<number>();
	/** For RETURNING: every row inserted or updated, with its values at that moment. */
	const processed: Cell[][] = [];
	let updated = 0;
	let mysqlCount = 0;
	for (const [n, s] of source.entries()) {
		const given = new Set<number>();
		const cells: Cell[] = table.columns.map((col) => col.default ?? null);
		targets.forEach((ci, j) => {
			if (j >= s.cells.length || s.defaults?.has(j)) return;
			given.add(ci);
			cells[ci] = assign(s.cells[j], s.info[j], table.columns[ci], table.name, dialect, n + 1);
		});
		// PostgreSQL's sequence moves on for every new row; elsewhere only an inserted row counts.
		const bumps: number[] = [];
		for (const ci of autos) {
			const col = table.columns[ci];
			if (given.has(ci) && dialect === 'postgres' && col.always)
				fail(`cannot insert a non-DEFAULT value into column "${col.name}"`);
			const fill = !given.has(ci) || (cells[ci] === null && dialect !== 'postgres');
			if (fill) cells[ci] = counters.get(ci)!;
			if (dialect !== 'postgres') bumps.push(ci);
			else if (fill) counters.set(ci, counters.get(ci)! + 1);
		}
		proposed.push(cells);
		// Is one of the keys already taken (by an old row or one this statement added)?
		let hit: { row: number; key: string } | undefined;
		for (const key of keys) {
			const at = key.map((k) => table.columns.findIndex((x) => x.name === k));
			const vals = at.map((a) => cells[a]);
			if (vals.some((v) => v === null)) continue;
			const k = groupKey(vals, dialect);
			const row = all.findIndex(
				(r) =>
					groupKey(
						at.map((a) => r[a]),
						dialect
					) === k
			);
			if (row >= 0) {
				hit = { row, key: keyText(key, vals) };
				break;
			}
		}
		if (!hit) {
			for (const ci of bumps) counters.set(ci, Math.max(counters.get(ci)!, Number(cells[ci]) + 1));
			all.push(cells);
			insertedIds.set(all.length - 1, first + n);
			touched.add(all.length - 1);
			processed.push(cells);
			outcomes.push({ action: 'insert' });
			mysqlCount += 1;
			continue;
		}
		if (c!.action === 'nothing') {
			outcomes.push({ action: 'skip', key: hit.key });
			continue;
		}
		if (dialect === 'postgres' && touched.has(hit.row))
			fail('ON CONFLICT DO UPDATE command cannot affect row a second time');
		const next = conflictUpdate(all[hit.row], cells, n + 1);
		if (!next) {
			outcomes.push({ action: 'keep', key: hit.key });
			continue;
		}
		if (hit.row < first && !before.has(hit.row)) before.set(hit.row, all[hit.row]);
		if (groupKey(next, 'postgres') !== groupKey(all[hit.row], 'postgres')) mysqlCount += 2;
		all[hit.row] = next;
		touched.add(hit.row);
		processed.push(next);
		outcomes.push({ action: 'update', key: hit.key });
		updated++;
	}
	const inserted = insertedIds.size;
	checkConstraints(table, all, touched, env.tables, dialect, updated ? 'update' : 'insert');
	const after: TableDef = {
		...table,
		rows: all,
		columns: table.columns.map((col, ci) =>
			counters.has(ci) && dialect === 'postgres' ? { ...col, nextValue: counters.get(ci) } : col
		)
	};

	const upsert: Step['upsert'] = c && {
		style: c.style,
		action: c.action,
		target: c.target,
		inserted,
		updated,
		skipped: outcomes.length - inserted - updated,
		mysql: mysqlCount
	};
	const idOf = (i: number) => insertedIds.get(i) ?? i;
	const columns = tableColumns(table, dialect, names);
	const newRows: StepRow[] = proposed.map((cells, n) => ({ id: first + n, cells }));
	const result: StepTable = {
		columns: tableColumns(table, dialect),
		rows: all.map((cells, i) => ({ id: idOf(i), cells }))
	};
	if (stmt.values || stmt.defaultValues) {
		steps.push({
			kind: 'values',
			span: stmt.spans.values,
			view: { columns, rows: newRows },
			out: { columns, rows: newRows },
			depth: 0,
			dml: 'insert'
		});
	}
	if (c) {
		const used = new Set(keys.flat());
		const keyColumns = tableColumns(table, dialect).map((col) =>
			used.has(col.name) ? { ...col, used: true } : col
		);
		const rows: StepRow[] = newRows.map((r, n) => ({
			...r,
			upsert: outcomes[n],
			state: outcomes[n].action === 'skip' || outcomes[n].action === 'keep' ? 'dropped' : undefined
		}));
		steps.push({
			kind: 'conflict',
			span: c.span,
			view: { columns: keyColumns, rows },
			out: { columns, rows: newRows.filter((_, n) => outcomes[n].action !== 'skip') },
			depth: 0,
			dml: 'insert',
			upsert
		});
	}
	const setNames = c?.sets.map((s) => s.column) ?? [];
	steps.push({
		kind: 'insert',
		span: stmt.spans.insert,
		view: {
			columns: tableColumns(table, dialect, setNames),
			rows: all.map((cells, i) =>
				insertedIds.has(i)
					? { id: idOf(i), cells, state: 'added' as const }
					: before.has(i)
						? { id: i, cells, state: 'changed' as const, before: before.get(i) }
						: { id: i, cells }
			)
		},
		out: result,
		depth: 0,
		dml: 'insert',
		affected: inserted + updated,
		upsert
	});
	return withReturning(
		{
			steps,
			result,
			affected: inserted + updated,
			tables: env.tables.map((t) => (t === table ? after : t))
		},
		stmt,
		table,
		processed,
		env
	);
}

export function runDml(stmt: DmlStmt, env: Env): DmlResult {
	// MySQL has no RETURNING: it refuses the statement before running it.
	const r = stmt.returning;
	if (r && env.dialect === 'mysql')
		syntaxError(env.sql.slice(r.span.start, r.span.end).trim(), env.dialect);
	if (stmt.kind !== 'insert' && stmt.bareAlias && env.dialect === 'sqlite')
		fail(`near "${stmt.table.alias}": syntax error`);
	if (stmt.kind === 'insert') return insert(stmt, env);
	if (stmt.kind === 'update') return update(stmt, env);
	return del(stmt, env);
}
