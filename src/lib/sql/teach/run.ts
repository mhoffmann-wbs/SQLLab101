// Runs a parsed query clause by clause in SQL's logical order and records each step for the visuals:
// WITH → (per SELECT: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT)
// → UNION / INTERSECT / EXCEPT → ORDER BY → LIMIT. Rows keep a stable `id` (their position in the first
// table; rows a join adds get new ids) through every step, so the UI can animate them. After grouping,
// a group carries the id of its first row.
//
// Subqueries: a CTE, a derived table or a subquery that doesn't refer to the outer query runs once; its
// steps appear before the step that uses it (one level deeper, with a `scope`), followed by a
// 'subquery' step with its result. A correlated subquery runs again for every outer row; its steps
// aren't shown, but the WHERE / HAVING view gets a column with its value per row.
import { scaleOf, type ColType, type TableDef } from '../dataset/types.ts';
import type { Cell, ColumnKind, Dialect, StatementResult } from '../types.ts';
import {
	aggregatesIn,
	children,
	sameExpr,
	subqueriesIn,
	windowsIn,
	type CastType,
	type FrameBound,
	type Expr,
	type OnConflict,
	type OrderItem,
	type DdlStmt,
	type DmlStmt,
	isDdl,
	type Query,
	type Statement,
	isDml,
	type SelectStmt,
	type SetOpLink,
	type Span,
	type SubqueryExpr,
	type TableRef
} from './ast.ts';
import {
	clean,
	compareValues,
	evalTyped,
	evaluate,
	T,
	truth,
	type AggExpr,
	type ColInfo,
	type EvalContext,
	type Lookup,
	type QueryValues,
	type Typed,
	type WindowExpr
} from './evaluate.ts';
import { TeachError } from './lexer.ts';
import { runDdl } from './ddl.ts';
import { runDml, type UpsertOutcome } from './dml.ts';
import { parseStatement } from './parser.ts';

export interface StepColumn {
	name: string;
	kind: ColumnKind;
	/** Fixed decimals for display (PostgreSQL prints NUMERIC(10,2) with two). */
	decimals?: number;
	/** Shown only to explain this step (e.g. a sort key that isn't in the SELECT list). */
	extra?: boolean;
	/** Shown only to explain this step: what a subquery gave for each row. */
	sub?: boolean;
	/** In a step's input: the column is read by this clause. */
	used?: boolean;
	/** In a SELECT step's output: computed, not copied from a column. */
	computed?: boolean;
	/** With joins: the table (alias) the column comes from. */
	table?: string;
	/** INSERT / UPDATE: the column gets new values. */
	target?: boolean;
	/** CREATE / ALTER TABLE: the type as written and the column's constraints. */
	declared?: string;
	badges?: string[];
	/** ALTER TABLE … DROP COLUMN: the column goes. */
	dropped?: boolean;
}

/**
 * kept/dropped: WHERE, HAVING, LIMIT, JOIN, INTERSECT, EXCEPT; padded: an outer join kept the row and
 * filled NULLs; duplicate: DISTINCT / UNION removed it; lookup: INTERSECT / EXCEPT only compare
 * against it (the right-hand query's rows). DELETE marks the rows it removes as dropped; added:
 * INSERT; changed: UPDATE (with the old values in `before`).
 */
export type RowState = 'kept' | 'dropped' | 'duplicate' | 'padded' | 'lookup' | 'added' | 'changed';

export interface StepRow {
	id: number;
	cells: Cell[];
	state?: RowState;
	/** WHERE / HAVING: what the condition gave for this row or group. */
	verdict?: boolean | null;
	/** DISTINCT / UNION: id of the earlier row this one duplicates. */
	duplicateOf?: number;
	/** GROUP BY: which group (0, 1, …) the row belongs to. */
	group?: number;
	/** UNION / INTERSECT / EXCEPT: which SELECT (1, 2, …) the row comes from. */
	source?: number;
	/** UPDATE: the row's values before the change. */
	before?: Cell[];
	/** DELETE: removed by ON DELETE CASCADE, not by the WHERE. */
	cascaded?: boolean;
	/** ON CONFLICT / ON DUPLICATE KEY: what happens to this new row. */
	upsert?: UpsertOutcome;
}

export interface StepTable {
	columns: StepColumn[];
	rows: StepRow[];
}

export type StepKind =
	| 'from'
	| 'join'
	| 'where'
	| 'groupBy'
	| 'having'
	| 'select'
	| 'distinct'
	| 'orderBy'
	| 'limit'
	| 'subquery'
	| 'setop'
	| 'window'
	| 'values'
	| 'conflict'
	| 'insert'
	| 'update'
	| 'delete'
	| 'cascade'
	| 'returning'
	| 'create'
	| 'alter'
	| 'drop';

/** Which part of the query a nested step belongs to. */
export interface StepScope {
	kind: 'cte' | 'subquery' | 'derived' | 'branch';
	/** CTE or derived table name. */
	name?: string;
	/** branch: the SELECT's position (1, 2, …) in UNION / INTERSECT / EXCEPT. */
	n?: number;
}

export interface Step {
	kind: StepKind;
	/** The clause in the query text, for highlighting. */
	span?: Span;
	/** The table as this step explains it (annotated with row states, verdicts, used columns). */
	view: StepTable;
	/** What this step passes on. */
	out: StepTable;
	/** 0 for the main query; 1 inside a CTE, subquery or one SELECT of a UNION; and so on. */
	depth: number;
	/** For depth > 0: which part of the query. */
	scope?: StepScope;
	/** The SELECT the step belongs to (missing for 'subquery', 'setop' and a compound ORDER BY/LIMIT). */
	stmt?: SelectStmt;
	/** JOIN: which kind, and the table it adds. */
	join?: { type: 'inner' | 'left' | 'right' | 'full' | 'cross'; table: string };
	/** GROUP BY / HAVING: how many groups. */
	groups?: number;
	/** 'subquery': what kind of result is handed on. */
	sub?: { kind: 'cte' | 'table' | 'scalar' | 'list' | 'exists'; name?: string };
	/** 'setop': the operator, and which SELECTs (1-based, first and last) it combines. */
	setop?: SetOpLink & { left: number[]; right: number[] };
	/** WHERE / HAVING / SELECT: a correlated subquery ran once per row. */
	correlated?: boolean;
	/** LIMIT: rows skipped by OFFSET. */
	offset?: number;
	/** 'window': how the (first) window function sees the rows. */
	window?: { partitions: number; ordered: boolean; running: boolean; frame: boolean };
	/** The steps of an INSERT / UPDATE / DELETE (FROM and WHERE find the rows it changes). */
	dml?: DmlStmt['kind'];
	/** 'insert' / 'update' / 'delete': how many rows it inserted, changed or deleted. */
	affected?: number;
	/** 'update': rows the WHERE found whose values stay the same (MySQL doesn't count them). */
	unchanged?: number;
	/** 'update' with FROM / JOIN: rows of the table that several joined rows matched (one of them is used). */
	ambiguous?: number;
	/** 'conflict' and the 'insert' of an upsert: the clause, and what it did with the new rows. */
	upsert?: {
		style: OnConflict['style'];
		action: OnConflict['action'];
		target: string[];
		inserted: number;
		updated: number;
		skipped: number;
		/** The count MySQL reports: 1 per inserted row, 2 per row whose values changed. */
		mysql: number;
	};
	/** 'cascade': the other table, and how many of its rows ON DELETE removed or set to NULL. */
	cascade?: { table: string; deleted: number; nulled: number };
	/** CREATE / ALTER / DROP TABLE. */
	ddl?: DdlStmt;
	/** CREATE TABLE IF NOT EXISTS / DROP TABLE IF EXISTS: nothing to do (the table was there / wasn't). */
	existed?: boolean;
}

export interface TeachRun {
	statement: Statement;
	steps: Step[];
	/** The query's result; for INSERT / UPDATE / DELETE the table after the change. */
	result: StepTable;
	/** INSERT / UPDATE / DELETE: rows inserted, changed or deleted. */
	affected?: number;
	/** RETURNING: the rows the statement hands back. */
	returned?: StepTable;
	/** Every table after the statement (the input for the next statement of a script). */
	tables: TableDef[];
}

export interface TeachOptions {
	dialect: Dialect;
	tables: TableDef[];
}

/** A query result with the type of each column, so it can be used as a table or a value. */
interface Rel {
	table: StepTable;
	info: ColInfo[];
}

/** Finds a column of an outer query (for correlated subqueries); undefined if there is none. */
type OuterLookup = (table: string | undefined, name: string) => ReturnType<Lookup> | undefined;

export interface Env {
	sql: string;
	dialect: Dialect;
	tables: TableDef[];
	/** Results of subqueries that don't depend on the outer row. */
	cache: Map<Query, Rel>;
	/** How many times a correlated subquery ran (to mark the steps that ran one). */
	correlatedRuns: number;
}

export interface Scope {
	depth: number;
	/** CTEs visible here. */
	ctes: Map<string, Rel>;
	outer?: OuterLookup;
}

interface WorkRow {
	id: number;
	source: Cell[];
}

interface Group {
	id: number;
	rows: WorkRow[];
	keys: Cell[];
}

/** A row of the SELECT output, plus how to evaluate further expressions (ORDER BY keys) for it. */
interface OutRow {
	id: number;
	out: Cell[];
	ctx?: () => EvalContext;
}

/** A column of the working relation (all tables of FROM and JOIN side by side). */
interface RelCol {
	qualifier: string;
	name: string;
	info: ColInfo;
	/** The primary key of the table the column belongs to (for GROUP BY's functional dependency). */
	pk: string[];
	step: StepColumn;
}

export const KIND: Record<ColType, ColumnKind> = {
	int: 'number',
	decimal: 'number',
	text: 'text',
	date: 'date',
	bool: 'bool'
};

function kindOf(values: Cell[]): ColumnKind {
	const present = values.filter((v) => v !== null);
	if (present.length === 0) return 'other';
	if (present.every((v) => typeof v === 'number')) return 'number';
	if (present.every((v) => typeof v === 'boolean')) return 'bool';
	if (present.every((v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))) return 'date';
	return 'text';
}

/** Booleans print as 1/0 outside PostgreSQL. */
function out(v: Cell, dialect: Dialect): Cell {
	return typeof v === 'boolean' && dialect !== 'postgres' ? (v ? 1 : 0) : v;
}

/** The column type of a computed value. */
function infoOf(t: Typed, dialect: Dialect): ColInfo {
	if (t.date) return { type: 'date' };
	if (typeof t.v === 'boolean') return { type: dialect === 'postgres' ? 'bool' : 'int' };
	if (typeof t.v === 'string') return { type: 'text' };
	if (typeof t.v === 'number') return t.int ? { type: 'int' } : { type: 'decimal', scale: t.scale };
	return { type: t.int ? 'int' : 'text' };
}

const PG_TYPE_NAMES: Record<string, string> = {
	INTEGER: 'int4',
	INT: 'int4',
	BIGINT: 'int8',
	SMALLINT: 'int2',
	TEXT: 'text',
	VARCHAR: 'varchar',
	CHAR: 'bpchar',
	NUMERIC: 'numeric',
	DECIMAL: 'numeric',
	REAL: 'float4',
	FLOAT: 'float8',
	'DOUBLE PRECISION': 'float8',
	DATE: 'date'
};

/** PostgreSQL's name for an unaliased output column. */
function pgName(e: Expr): string | undefined {
	switch (e.kind) {
		case 'column':
			return e.name;
		case 'call':
		case 'agg':
			return e.name.toLowerCase();
		case 'case':
			return 'case';
		case 'extract':
			return 'extract';
		case 'cast':
			return pgName(e.expr) ?? pgTypeName(e.type);
		case 'dateLiteral':
			return 'date';
		case 'currentDate':
			return 'current_date';
		case 'exists':
			return 'exists';
		case 'window':
			return pgName(e.fn);
		case 'subquery': {
			const item = e.query.selects[0].items[0];
			if (item?.kind !== 'expr') return undefined;
			return item.alias ?? pgName(item.expr);
		}
		default:
			return undefined;
	}
}
function pgTypeName(t: CastType): string {
	return PG_TYPE_NAMES[t.name] ?? t.name.toLowerCase();
}

/** Grouping key: equal values (MySQL: case-insensitively) land in the same group. */
export function groupKey(values: Cell[], dialect: Dialect): string {
	return JSON.stringify(
		values.map((v) =>
			typeof v === 'string' && dialect === 'mysql'
				? v.toLowerCase()
				: typeof v === 'boolean'
					? Number(v)
					: v
		)
	);
}

export function fail(
	message: string,
	kind: TeachError['kind'] = 'runtime',
	position?: number
): never {
	throw new TeachError(message, kind, position);
}

/** An aggregate over values (NULLs already removed, DISTINCT already applied). */
function aggregateValues(name: AggExpr['name'], vals: Typed[], dialect: Dialect): Typed {
	const nums = () => vals.map((t) => (typeof t.v === 'number' ? t.v : Number(t.v)));
	switch (name) {
		case 'COUNT':
			return T(vals.length, true);
		case 'SUM': {
			if (vals.length === 0) return T(null);
			const s = nums().reduce((a, b) => a + b, 0);
			const scale = Math.max(...vals.map((t) => t.scale ?? 0)) || undefined;
			return T(
				dialect === 'sqlite' ? s : clean(s),
				vals.every((t) => t.int),
				scale
			);
		}
		case 'AVG': {
			if (vals.length === 0) return T(null);
			const avg = nums().reduce((a, b) => a + b, 0) / vals.length;
			return T(dialect === 'sqlite' ? avg : clean(avg));
		}
		case 'MIN':
		case 'MAX': {
			let best: Typed | null = null;
			for (const t of vals) {
				const c = best ? compareValues(t.v, best.v, dialect) : 0;
				if (!best || (name === 'MIN' ? c < 0 : c > 0)) best = t;
			}
			return best ?? T(null);
		}
	}
}

/** A query result shown as a table of its own: without the marks of the step that built it. */
function plain(t: StepTable): StepTable {
	return {
		columns: t.columns.map(({ name, kind, decimals }) => ({ name, kind, decimals })),
		rows: t.rows
	};
}

/** Marks steps of a nested query with the part of the query they belong to (innermost wins). */
function inScope(steps: Step[], scope: StepScope): Step[] {
	for (const s of steps) s.scope ??= scope;
	return steps;
}

export function runTeach(sql: string, opts: TeachOptions): TeachRun {
	const statement = parseStatement(sql);
	const env: Env = {
		sql,
		dialect: opts.dialect,
		tables: opts.tables,
		cache: new Map(),
		correlatedRuns: 0
	};
	if (isDml(statement)) {
		const r = runDml(statement, env);
		return { statement, ...r };
	}
	if (isDdl(statement)) return { statement, ...runDdl(statement, env) };
	const { steps, result } = runQuery(statement, env, { depth: 0, ctes: new Map() });
	return { statement, steps, result: result.table, tables: opts.tables };
}

/** WITH, then one SELECT or several combined with UNION / INTERSECT / EXCEPT, then ORDER BY / LIMIT. */
export function runQuery(q: Query, env: Env, scope: Scope): { steps: Step[]; result: Rel } {
	const { dialect } = env;
	const steps: Step[] = [];
	let ctes = scope.ctes;
	if (q.with.length) {
		ctes = new Map(ctes);
		const names = new Set<string>();
		for (const cte of q.with) {
			if (names.has(cte.name)) {
				fail(
					dialect === 'postgres'
						? `WITH query name "${cte.name}" specified more than once`
						: dialect === 'sqlite'
							? `duplicate WITH table name: ${cte.name}`
							: `Not unique table/alias: '${cte.name}'`,
					'runtime',
					cte.span.start
				);
			}
			names.add(cte.name);
			const r = runQuery(cte.query, env, { depth: scope.depth + 1, ctes, outer: scope.outer });
			let rel = r.result;
			if (cte.columns.length) {
				if (cte.columns.length !== rel.info.length) {
					fail(
						dialect === 'postgres'
							? `WITH query "${cte.name}" has ${rel.info.length} columns available but ${cte.columns.length} columns specified`
							: dialect === 'sqlite'
								? `table ${cte.name} has ${rel.info.length} values for ${cte.columns.length} columns`
								: `In definition of view, derived table or common table expression, SELECT list and column names list have different column counts`,
						'runtime',
						cte.span.start
					);
				}
				rel = {
					info: rel.info,
					table: {
						columns: rel.table.columns.map((c, i) => ({ ...c, name: cte.columns[i] })),
						rows: rel.table.rows
					}
				};
			}
			const cteScope: StepScope = { kind: 'cte', name: cte.name };
			steps.push(...inScope(r.steps, cteScope));
			steps.push({
				kind: 'subquery',
				span: cte.span,
				view: plain(rel.table),
				out: plain(rel.table),
				depth: scope.depth + 1,
				scope: cteScope,
				sub: { kind: 'cte', name: cte.name }
			});
			ctes.set(cte.name, rel);
		}
	}
	const inner: Scope = { ...scope, ctes };
	if (q.selects.length === 1) {
		const r = runSelect(q.selects[0], env, inner);
		return { steps: [...steps, ...r.steps], result: r.result };
	}

	// --- UNION / INTERSECT / EXCEPT ---
	const branches = q.selects.map((stmt, i) => {
		const r = runSelect(stmt, env, { ...inner, depth: scope.depth + 1 });
		steps.push(...inScope(r.steps, { kind: 'branch', n: i + 1 }));
		return r.result;
	});
	// Every row gets an id that is unique across all SELECTs: its position in the list of all rows.
	let offset = 0;
	interface Part {
		rel: Rel;
		/** Which SELECTs (1-based) the rows come from. */
		members: number[];
		rows: StepRow[];
	}
	const parts: Part[] = branches.map((rel, i) => {
		const rows = rel.table.rows.map((r, k) => ({ id: offset + k, cells: r.cells, source: i + 1 }));
		offset += rows.length;
		return { rel, members: [i + 1], rows };
	});
	const ops = [...q.ops];
	const combine = (k: number) => {
		const op = ops[k];
		const a = parts[k];
		const b = parts[k + 1];
		const combined = setOperation(op, a, b, env);
		parts.splice(k, 2, combined.part);
		ops.splice(k, 1);
		steps.push({
			kind: 'setop',
			span: op.span,
			view: combined.view,
			out: combined.part.rel.table,
			depth: scope.depth,
			setop: { ...op, left: a.members, right: b.members }
		});
	};
	// PostgreSQL and MySQL: INTERSECT binds tighter than UNION and EXCEPT. SQLite: left to right.
	if (dialect !== 'sqlite') {
		for (let k = 0; k < ops.length;) {
			if (ops[k].op === 'INTERSECT') combine(k);
			else k++;
		}
	}
	while (ops.length) combine(0);
	const combined = parts[0];
	let rel = combined.rel;

	// --- ORDER BY / LIMIT of the combined result: only output columns ---
	const columns = rel.table.columns;
	let rows: OutRow[] = rel.table.rows.map((r) => ({ id: r.id, out: r.cells }));
	const project = (): StepTable => ({
		columns,
		rows: rows.map((r) => ({ id: r.id, cells: r.out }))
	});
	if (q.orderBy.length) {
		const keyFns = q.orderBy.map((o, n) => {
			const e = o.expr;
			if (e.kind === 'literal' && typeof e.value === 'number') {
				const i = e.value - 1;
				if (Number.isInteger(e.value) && i >= 0 && i < columns.length)
					return (r: OutRow) => r.out[i];
			}
			if (e.kind === 'column' && e.table === undefined) {
				const i = columns.findIndex((c) => c.name === e.name);
				if (i >= 0) return (r: OutRow) => r.out[i];
			}
			const nth = ['1st', '2nd', '3rd'][n] ?? `${n + 1}th`;
			return fail(
				dialect === 'postgres'
					? 'invalid UNION/INTERSECT/EXCEPT ORDER BY clause (sort by a column of the result)'
					: dialect === 'sqlite'
						? `${nth} ORDER BY term does not match any column in the result set`
						: `Unknown column in 'order clause' (sort by a column of the result)`,
				'runtime',
				q.spans.orderBy?.start
			);
		});
		const sorted = sortRows(rows, keyFns, q.orderBy, dialect);
		rows = sorted.map((k) => k.r);
		steps.push({
			kind: 'orderBy',
			span: q.spans.orderBy,
			view: project(),
			out: project(),
			depth: scope.depth
		});
	}
	if (q.limit !== undefined) {
		const r = limitStep(rows, columns, q.limit, q.offset);
		rows = r.rows;
		steps.push({
			kind: 'limit',
			span: q.spans.limit,
			view: r.view,
			out: project(),
			depth: scope.depth,
			offset: q.offset
		});
	}
	rel = { info: rel.info, table: project() };
	return { steps, result: rel };
}

const PG_TYPE_OF: Record<ColType, string> = {
	int: 'integer',
	decimal: 'numeric',
	text: 'text',
	date: 'date',
	bool: 'boolean'
};
const typeFamily = (t: ColType) => (t === 'int' || t === 'decimal' ? 'number' : t);

/** Combines two results; `view` shows the rows of both with what happened to each. */
function setOperation(
	op: SetOpLink,
	a: { rel: Rel; members: number[]; rows: StepRow[] },
	b: { rel: Rel; members: number[]; rows: StepRow[] },
	env: Env
): {
	part: { rel: Rel; members: number[]; rows: StepRow[] };
	view: StepTable;
} {
	const { dialect } = env;
	const width = a.rel.info.length;
	if (b.rel.info.length !== width) {
		fail(
			dialect === 'postgres'
				? `each ${op.op} query must have the same number of columns`
				: dialect === 'sqlite'
					? `SELECTs to the left and right of ${op.op}${op.all ? ' ALL' : ''} do not have the same number of result columns`
					: 'The used SELECT statements have a different number of columns',
			'runtime',
			op.span.start
		);
	}
	if (op.all && op.op !== 'UNION' && dialect === 'sqlite') {
		fail('near "ALL": syntax error (SQLite has only UNION ALL)', 'runtime', op.span.start);
	}
	// PostgreSQL wants the same kind of value in each column; SQLite and MySQL mix them.
	if (dialect === 'postgres') {
		a.rel.info.forEach((x, i) => {
			const y = b.rel.info[i];
			const known = (rows: StepRow[]) => rows.some((r) => r.cells[i] !== null);
			if (!known(a.rows) || !known(b.rows)) return;
			if (typeFamily(x.type) !== typeFamily(y.type)) {
				fail(
					`${op.op} types ${PG_TYPE_OF[x.type]} and ${PG_TYPE_OF[y.type]} cannot be matched`,
					'runtime',
					op.span.start
				);
			}
		});
	}
	const key = (r: StepRow) => groupKey(r.cells, dialect);
	const view: StepRow[] = [];
	const kept: StepRow[] = [];
	const keep = (r: StepRow) => {
		view.push({ ...r, state: 'kept' });
		kept.push(r);
	};
	if (op.op === 'UNION') {
		const seen = new Map<string, number>();
		for (const r of [...a.rows, ...b.rows]) {
			const first = seen.get(key(r));
			if (op.all || first === undefined) {
				seen.set(key(r), r.id);
				keep(r);
			} else view.push({ ...r, state: 'duplicate', duplicateOf: first });
		}
	} else {
		// How often each row occurs on the right.
		const right = new Map<string, number>();
		for (const r of b.rows) right.set(key(r), (right.get(key(r)) ?? 0) + 1);
		const seen = new Map<string, number>();
		for (const r of a.rows) {
			const k = key(r);
			const first = seen.get(k);
			if (!op.all && first !== undefined) {
				view.push({ ...r, state: 'duplicate', duplicateOf: first });
				continue;
			}
			const n = right.get(k) ?? 0;
			// ALL: each right-hand row matches one left-hand row.
			if (op.all && n > 0) right.set(k, n - 1);
			const inRight = n > 0;
			if (inRight === (op.op === 'INTERSECT')) {
				seen.set(k, r.id);
				keep(r);
			} else view.push({ ...r, state: 'dropped' });
		}
		for (const r of b.rows) view.push({ ...r, state: 'lookup' });
	}
	const info = a.rel.info.map((x, i) =>
		a.rows.every((r) => r.cells[i] === null) ? b.rel.info[i] : x
	);
	const columns = a.rel.table.columns.map((c, i) => ({
		...c,
		kind: c.kind === 'other' ? b.rel.table.columns[i].kind : c.kind,
		used: undefined,
		computed: undefined
	}));
	const outRows = kept.map((r) => ({ id: r.id, cells: r.cells }));
	return {
		part: {
			rel: { info, table: { columns, rows: outRows } },
			members: [...a.members, ...b.members],
			rows: kept
		},
		view: { columns, rows: view }
	};
}

/** Sorts rows by the ORDER BY keys (stable); returns each row with its keys. */
function sortRows(
	rows: OutRow[],
	keyFns: ((r: OutRow) => Cell)[],
	orderBy: OrderItem[],
	dialect: Dialect
): { r: OutRow; keys: Cell[] }[] {
	const keyed = rows.map((r) => ({ r, keys: keyFns.map((f) => f(r)) }));
	keyed.sort((a, b) => {
		for (let k = 0; k < orderBy.length; k++) {
			const o = orderBy[k];
			const x = a.keys[k];
			const y = b.keys[k];
			if (x === null && y === null) continue;
			if (x === null || y === null) {
				// Default NULL position: PostgreSQL treats NULL as largest, SQLite/MySQL as smallest.
				const nullsFirst = o.nulls
					? o.nulls === 'first'
					: dialect === 'postgres'
						? o.desc
						: !o.desc;
				return (x === null ? -1 : 1) * (nullsFirst ? 1 : -1);
			}
			const c = compareValues(x, y, dialect);
			if (c !== 0) return o.desc ? -c : c;
		}
		return 0; // stable: ties keep their order
	});
	return keyed;
}

function limitStep(
	rows: OutRow[],
	columns: StepColumn[],
	limit: number,
	offset = 0
): { rows: OutRow[]; view: StepTable } {
	const to = offset + limit;
	return {
		rows: rows.slice(offset, to),
		view: {
			columns,
			rows: rows.map((r, i) => ({
				id: r.id,
				cells: r.out,
				state: i >= offset && i < to ? 'kept' : 'dropped'
			}))
		}
	};
}

/** A short label for a subquery column: "(SELECT AVG(price) …)". */
function subLabel(e: SubqueryExpr, sql: string): string {
	const text = sql.slice(e.span.start, e.span.end).replace(/\s+/g, ' ').trim();
	const max = 28;
	if (text.length <= max) return text;
	return `${text.slice(0, max - 2).trimEnd()} …)`;
}

/** One SELECT: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT. */
export function runSelect(
	stmt: SelectStmt,
	env: Env,
	scope: Scope
): { steps: Step[]; result: Rel } {
	const { dialect, sql } = env;
	const depth = scope.depth;
	const textOf = (span: Span) => sql.slice(span.start, span.end).trim();
	const multi = stmt.joins.length > 0;
	const steps: Step[] = [];
	const push = (step: Omit<Step, 'depth' | 'stmt'>) => steps.push({ ...step, depth, stmt });

	// --- subqueries ---
	/** Runs a subquery for the current outer row; caches it (and shows its steps) if it doesn't use that row. */
	function runSub(e: SubqueryExpr, outer: OuterLookup): QueryValues {
		const cached = env.cache.get(e.query);
		if (cached) return values(cached);
		let correlated = false;
		const r = runQuery(e.query, env, {
			depth: depth + 1,
			ctes: scope.ctes,
			outer: (t, name) => {
				const hit = outer(t, name);
				if (hit) correlated = true;
				return hit;
			}
		});
		if (correlated) {
			env.correlatedRuns++;
		} else {
			env.cache.set(e.query, r.result);
			const subScope: StepScope = { kind: 'subquery' };
			steps.push(...inScope(r.steps, subScope));
			steps.push({
				kind: 'subquery',
				span: e.span,
				view: plain(r.result.table),
				out: plain(r.result.table),
				depth: depth + 1,
				scope: subScope,
				sub: { kind: e.kind === 'subquery' ? 'scalar' : e.kind === 'exists' ? 'exists' : 'list' }
			});
		}
		return values(r.result);
	}
	const values = (rel: Rel): QueryValues => ({
		rows: rel.table.rows.map((r) => r.cells),
		info: rel.info
	});

	// --- the working relation ---
	const cols: RelCol[] = [];
	const qualifiers: string[] = [];
	let derivedCount = 0;
	function addTable(ref: TableRef, position?: number): Cell[][] {
		let source: { columns: { name: string; info: ColInfo }[]; rows: Cell[][]; pk: string[] };
		if (ref.subquery) {
			if (!ref.alias && dialect === 'mysql') {
				fail('Every derived table must have its own alias', 'runtime', position);
			}
			const r = runQuery(ref.subquery, env, {
				depth: depth + 1,
				ctes: scope.ctes,
				outer: scope.outer
			});
			const derivedScope: StepScope = { kind: 'derived', name: ref.alias };
			steps.push(...inScope(r.steps, derivedScope));
			steps.push({
				kind: 'subquery',
				span: ref.subquerySpan,
				view: plain(r.result.table),
				out: plain(r.result.table),
				depth: depth + 1,
				scope: derivedScope,
				sub: { kind: 'table', name: ref.alias }
			});
			source = {
				columns: r.result.table.columns.map((c, i) => ({ name: c.name, info: r.result.info[i] })),
				rows: r.result.table.rows.map((row) => row.cells),
				pk: []
			};
		} else {
			const cte = scope.ctes.get(ref.table);
			const table = env.tables.find((t) => t.name === ref.table);
			if (cte) {
				source = {
					columns: cte.table.columns.map((c, i) => ({ name: c.name, info: cte.info[i] })),
					rows: cte.table.rows.map((row) => row.cells),
					pk: []
				};
			} else if (table) {
				source = {
					columns: table.columns.map((c) => ({
						name: c.name,
						info: { type: c.type, scale: scaleOf(c) }
					})),
					rows: table.rows,
					pk: table.primaryKey
				};
			} else {
				return fail(
					dialect === 'postgres'
						? `relation "${ref.table}" does not exist`
						: dialect === 'sqlite'
							? `no such table: ${ref.table}`
							: `Table '${ref.table}' doesn't exist`,
					'runtime',
					position
				);
			}
		}
		const q = ref.alias ?? (ref.subquery ? `(subquery ${++derivedCount})` : ref.table);
		if (qualifiers.includes(q)) {
			fail(
				dialect === 'postgres'
					? `table name "${q}" specified more than once`
					: dialect === 'sqlite'
						? `ambiguous column name: ${q}.id (give each table its own alias)`
						: `Not unique table/alias: '${q}'`,
				'runtime',
				position
			);
		}
		qualifiers.push(q);
		for (const c of source.columns) {
			cols.push({
				qualifier: q,
				name: c.name,
				info: c.info,
				pk: source.pk,
				step: {
					name: c.name,
					kind: KIND[c.info.type],
					decimals:
						c.info.type === 'decimal' && dialect !== 'sqlite' && c.info.scale !== undefined
							? c.info.scale
							: undefined,
					table: multi ? q : undefined
				}
			});
		}
		return source.rows;
	}
	/** The column's index; undefined if it isn't in this query (it may be an outer query's). */
	function find(t: string | undefined, name: string): number | undefined {
		if (t !== undefined && !qualifiers.includes(t)) return undefined;
		const hits: number[] = [];
		cols.forEach((c, i) => {
			if (c.name === name && (t === undefined || c.qualifier === t)) hits.push(i);
		});
		if (hits.length > 1) {
			fail(
				dialect === 'postgres'
					? `column reference "${name}" is ambiguous`
					: dialect === 'sqlite'
						? `ambiguous column name: ${name}`
						: `Column '${name}' in field list is ambiguous`
			);
		}
		return hits[0];
	}
	function missing(t: string | undefined, name: string): never {
		if (t !== undefined && !qualifiers.includes(t)) {
			fail(
				dialect === 'postgres'
					? `missing FROM-clause entry for table "${t}"`
					: dialect === 'sqlite'
						? `no such column: ${t}.${name}`
						: `Unknown column '${t}.${name}' in 'field list'`
			);
		}
		const full = t ? `${t}.${name}` : name;
		return fail(
			dialect === 'postgres'
				? `column ${t ? full : `"${name}"`} does not exist`
				: dialect === 'sqlite'
					? `no such column: ${full}`
					: `Unknown column '${full}' in 'field list'`
		);
	}
	function resolve(t: string | undefined, name: string): number {
		const i = find(t, name);
		if (i === undefined) {
			if (scope.outer?.(t, name)) return -1;
			missing(t, name);
		}
		return i!;
	}
	const valueAt = (row: Cell[], i: number) => ({ value: row[i] ?? null, ...cols[i].info });
	const lookupIn =
		(row: Cell[], used?: Set<number>): Lookup =>
		(t, name) => {
			const i = find(t, name);
			if (i === undefined) return scope.outer?.(t, name) ?? missing(t, name);
			used?.add(i);
			return valueAt(row, i);
		};
	/** This query's row as the outer row of a subquery. */
	const outerFor =
		(row: Cell[]): OuterLookup =>
		(t, name) => {
			const i = find(t, name);
			return i === undefined ? scope.outer?.(t, name) : valueAt(row, i);
		};
	const rowCtx = (row: Cell[], used?: Set<number>, clause?: string): EvalContext => ({
		dialect,
		lookup: lookupIn(row, used),
		clause,
		query: (e) => runSub(e, outerFor(row))
	});
	const columnsWith = (used?: Set<number>): StepColumn[] =>
		cols.map((c, i) => ({ ...c.step, used: used ? used.has(i) : undefined }));
	/** Did a correlated subquery run while computing `f`? */
	function watchCorrelated<R>(f: () => R): [R, boolean] {
		const before = env.correlatedRuns;
		const r = f();
		return [r, env.correlatedRuns > before];
	}
	/** Columns with what each subquery in `e` gave per row (scalar value; EXISTS / IN: true/false). */
	function subColumns(
		e: Expr | undefined,
		ctxs: EvalContext[]
	): { cols: StepColumn[]; cells: Cell[][] } {
		const subs = subqueriesIn(e);
		const cells = ctxs.map((ctx) => subs.map((s) => out(evaluate(s, ctx), dialect)));
		return {
			cols: subs.map((s, k) => ({
				name: subLabel(s, sql),
				kind: kindOf(cells.map((c) => c[k])),
				sub: true
			})),
			cells
		};
	}

	// --- FROM ---
	let rows: WorkRow[];
	if (stmt.from) {
		const first = addTable(stmt.from, stmt.spans.from?.start);
		rows = first.map((r, id) => ({ id, source: [...r] }));
	} else {
		rows = [{ id: 0, source: [] }]; // SELECT 1 + 1: one row without columns
	}
	let nextId = rows.length;
	const relation = (): StepTable => ({
		columns: columnsWith(),
		rows: rows.map((r) => ({ id: r.id, cells: r.source }))
	});
	if (stmt.from) push({ kind: 'from', span: stmt.spans.from, view: relation(), out: relation() });

	// --- JOIN ---
	for (const j of stmt.joins) {
		if (j.type === 'full' && dialect === 'mysql') {
			fail(
				'MySQL has no FULL JOIN. Combine a LEFT JOIN and a RIGHT JOIN with UNION.',
				'runtime',
				j.span.start
			);
		}
		const leftWidth = cols.length;
		const rightRows = addTable(j, j.span.start);
		const used = new Set<number>();
		const nullsLeft: Cell[] = Array(leftWidth).fill(null);
		const nullsRight: Cell[] = Array(cols.length - leftWidth).fill(null);
		const kept: WorkRow[] = [];
		const viewRows: StepRow[] = [];
		const matchedRight = new Set<number>();
		const outer = (side: 'left' | 'right') => j.type === 'full' || j.type === side;
		for (const l of rows) {
			let matches = 0;
			rightRows.forEach((rr, ri) => {
				const source = [...l.source, ...rr];
				if (j.on && truth(evaluate(j.on, rowCtx(source, used, 'JOIN conditions'))) !== true) return;
				matchedRight.add(ri);
				const id = matches++ === 0 ? l.id : nextId++;
				kept.push({ id, source });
				viewRows.push({ id, cells: source, state: 'kept' });
			});
			if (matches === 0) {
				const source = [...l.source, ...nullsRight];
				if (outer('left')) kept.push({ id: l.id, source });
				viewRows.push({ id: l.id, cells: source, state: outer('left') ? 'padded' : 'dropped' });
			}
		}
		// Report unknown columns in ON even when there is nothing to match.
		if (j.on && (rows.length === 0 || rightRows.length === 0)) {
			evaluate(j.on, rowCtx(Array(cols.length).fill(null), used, 'JOIN conditions'));
		}
		if (j.type !== 'cross') {
			rightRows.forEach((rr, ri) => {
				if (matchedRight.has(ri)) return;
				const source = [...nullsLeft, ...rr];
				const id = nextId++;
				if (outer('right')) kept.push({ id, source });
				viewRows.push({ id, cells: source, state: outer('right') ? 'padded' : 'dropped' });
			});
		}
		rows = kept;
		push({
			kind: 'join',
			span: j.span,
			view: { columns: columnsWith(used), rows: viewRows },
			out: relation(),
			join: { type: j.type, table: j.table }
		});
	}
	const nullRow = (): Cell[] => Array(cols.length).fill(null);

	// --- WHERE ---
	if (stmt.where) {
		const where = stmt.where;
		const used = new Set<number>();
		const [verdicts, correlated] = watchCorrelated(() => {
			const v = rows.map((r) => truth(evaluate(where, rowCtx(r.source, used, 'WHERE'))));
			if (rows.length === 0) evaluate(where, rowCtx(nullRow(), used, 'WHERE'));
			return v;
		});
		const subs = subColumns(
			where,
			rows.map((r) => rowCtx(r.source))
		);
		const view: StepTable = {
			// Subquery values first, next to the verdict: the relation can be wide.
			columns: [...subs.cols, ...columnsWith(used)],
			rows: rows.map((r, i) => ({
				id: r.id,
				cells: [...subs.cells[i], ...r.source],
				verdict: verdicts[i],
				state: verdicts[i] === true ? 'kept' : 'dropped'
			}))
		};
		rows = rows.filter((_, i) => verdicts[i] === true);
		push({ kind: 'where', span: stmt.spans.where, view, out: relation(), correlated });
	}

	// --- GROUP BY ---
	const hasAggregates =
		stmt.items.some((i) => i.kind === 'expr' && aggregatesIn(i.expr).length > 0) ||
		stmt.orderBy.some((o) => aggregatesIn(o.expr).length > 0);
	const grouped = stmt.groupBy.length > 0 || hasAggregates || !!stmt.having;
	// GROUP BY 1 and GROUP BY alias refer to SELECT items.
	const groupExprs = stmt.groupBy.map((g, k) => {
		const position = stmt.groupSpans[k]?.start;
		if (g.kind === 'literal' && typeof g.value === 'number') {
			const item = stmt.items[g.value - 1];
			if (!item || !Number.isInteger(g.value)) {
				fail(`GROUP BY position ${g.value} is not in select list`, 'runtime', position);
			}
			if (item!.kind === 'star') fail("The visualiser can't group by *", 'unsupported', position);
			return (item as { expr: Expr }).expr;
		}
		if (g.kind === 'column' && !g.table && !cols.some((c) => c.name === g.name)) {
			const item = stmt.items.find((i) => i.kind === 'expr' && i.alias === g.name);
			if (item?.kind === 'expr') return item.expr;
		}
		if (aggregatesIn(g).length) {
			fail(
				dialect === 'mysql'
					? `Can't group on '${textOf(stmt.groupSpans[k])}'`
					: 'aggregate functions are not allowed in GROUP BY',
				'runtime',
				position
			);
		}
		return g;
	});

	// PostgreSQL and MySQL: every column outside an aggregate must be grouped (or depend on a grouped
	// primary key). SQLite allows it and takes the value from one row of the group.
	function groupedColumn(i: number): boolean {
		return groupExprs.some((g) => {
			if (g.kind !== 'column') return false;
			const gi = resolve(g.table, g.name);
			if (gi === i) return true;
			if (gi < 0) return false;
			const gc = cols[gi];
			const c = cols[i];
			return gc.qualifier === c.qualifier && c.pk.length === 1 && c.pk[0] === gc.name;
		});
	}
	function checkGrouped(e: Expr, where: string) {
		if (dialect === 'sqlite') return;
		if (groupExprs.some((g) => sameExpr(g, e))) return;
		if (e.kind === 'agg') return;
		if (e.kind === 'column') {
			const i = resolve(e.table, e.name);
			if (i < 0 || groupedColumn(i)) return; // an outer query's column is one value here
			const full = `${cols[i].qualifier}.${e.name}`;
			fail(
				dialect === 'postgres'
					? `column "${full}" must appear in the GROUP BY clause or be used in an aggregate function`
					: `${where} contains nonaggregated column '${full}', which is not in GROUP BY`
			);
		}
		children(e).forEach((c) => checkGrouped(c, where));
	}

	let groups: Group[] = [];
	if (grouped) {
		const used = new Set<number>();
		if (groupExprs.length === 0) {
			// Aggregates without GROUP BY: the whole table is one group, even when it is empty.
			groups = [{ id: rows[0]?.id ?? 0, rows, keys: [] }];
		} else {
			const byKey = new Map<string, Group>();
			for (const r of rows) {
				const ctx = rowCtx(r.source, used, 'GROUP BY');
				const keys = groupExprs.map((g) => out(evaluate(g, ctx), dialect));
				const key = groupKey(keys, dialect);
				let g = byKey.get(key);
				if (!g) {
					g = { id: r.id, rows: [], keys };
					byKey.set(key, g);
					groups.push(g);
				}
				g.rows.push(r);
			}
			if (rows.length === 0) groupExprs.forEach((g) => evaluate(g, rowCtx(nullRow(), used)));
			// Group expressions that aren't plain columns get their own column in the view.
			const extra = groupExprs.map((g, k) => ({ g, k })).filter(({ g }) => g.kind !== 'column');
			const columns: StepColumn[] = [
				...columnsWith(used),
				...extra.map(({ k }) => ({
					name: textOf(stmt.groupSpans[k]),
					kind: kindOf(groups.map((g) => g.keys[k])),
					computed: true
				}))
			];
			const view: StepTable = {
				columns,
				rows: groups.flatMap((g, gi) =>
					g.rows.map((r) => ({
						id: r.id,
						cells: [...r.source, ...extra.map(({ k }) => g.keys[k])],
						group: gi
					}))
				)
			};
			push({
				kind: 'groupBy',
				span: stmt.spans.groupBy,
				view,
				out: view,
				groups: groups.length
			});
		}
	}

	// The row a group's plain columns are read from. SQLite: the row with the MIN/MAX if the query
	// has exactly one such aggregate, otherwise the first row.
	const minMax = stmt.items
		.flatMap((i) => (i.kind === 'expr' ? aggregatesIn(i.expr) : []))
		.filter((a) => a.name === 'MIN' || a.name === 'MAX');
	function representative(g: Group): Cell[] {
		if (g.rows.length === 0) return nullRow();
		if (dialect === 'sqlite' && minMax.length === 1 && minMax[0].arg) {
			const a = minMax[0];
			let best: WorkRow | undefined;
			let bestV: Cell = null;
			for (const r of g.rows) {
				const v = evaluate(a.arg!, rowCtx(r.source));
				if (v === null) continue;
				const c = best ? compareValues(v, bestV, dialect) : 0;
				if (!best || (a.name === 'MIN' ? c < 0 : c > 0)) {
					best = r;
					bestV = v;
				}
			}
			if (best) return best.source;
		}
		return g.rows[0].source;
	}
	function aggregateOver(g: Group, used?: Set<number>): (e: AggExpr) => Typed {
		return (e) => {
			const nested = (): never =>
				fail(
					dialect === 'postgres'
						? 'aggregate function calls cannot be nested'
						: dialect === 'sqlite'
							? `misuse of aggregate function ${e.name}()`
							: 'Invalid use of group function'
				);
			const argCtx = (row: Cell[]): EvalContext => ({
				...rowCtx(row, used),
				aggregate: nested
			});
			if (!e.arg) return T(g.rows.length, true);
			let vals = g.rows.map((r) => evalTyped(e.arg!, argCtx(r.source))).filter((t) => t.v !== null);
			if (g.rows.length === 0) evalTyped(e.arg, argCtx(nullRow()));
			if (e.distinct) {
				const seen = new Set<string>();
				vals = vals.filter((t) => {
					const k = groupKey([t.v], dialect);
					if (seen.has(k)) return false;
					seen.add(k);
					return true;
				});
			}
			return aggregateValues(e.name, vals, dialect);
		};
	}
	const groupCtx = (g: Group, used?: Set<number>): EvalContext => ({
		...rowCtx(representative(g), used),
		aggregate: aggregateOver(g, used)
	});
	const groupedRows = (): StepRow[] =>
		groups.flatMap((g, gi) => g.rows.map((r) => ({ id: r.id, cells: r.source, group: gi })));

	// --- HAVING ---
	if (stmt.having) {
		const having = stmt.having;
		checkGrouped(having, 'HAVING clause');
		const aggs: AggExpr[] = [];
		for (const a of aggregatesIn(having)) {
			if (!aggs.some((b) => textOf(b.span) === textOf(a.span))) aggs.push(a);
		}
		const [results, correlated] = watchCorrelated(() =>
			groups.map((g) => {
				const ctx = groupCtx(g);
				return {
					g,
					verdict: truth(evaluate(having, ctx)),
					values: aggs.map((a) => out(evalTyped(a, ctx).v, dialect))
				};
			})
		);
		const subs = subColumns(
			having,
			groups.map((g) => groupCtx(g))
		);
		const columns: StepColumn[] = [
			...groupExprs.map((g, k) => ({
				name: g.kind === 'column' ? g.name : textOf(stmt.groupSpans[k]),
				kind: kindOf(groups.map((x) => x.keys[k]))
			})),
			...aggs.map((a, k) => ({
				name: textOf(a.span),
				kind: kindOf(results.map((r) => r.values[k])),
				computed: true
			})),
			...subs.cols
		];
		const view: StepTable = {
			columns,
			rows: results.map(({ g, verdict, values: v }, i) => ({
				id: g.id,
				cells: [...g.keys, ...v, ...subs.cells[i]],
				verdict,
				state: verdict === true ? 'kept' : 'dropped'
			}))
		};
		groups = results.filter((r) => r.verdict === true).map((r) => r.g);
		push({
			kind: 'having',
			span: stmt.spans.having,
			view,
			out: { columns: columnsWith(), rows: groupedRows() },
			groups: results.length,
			correlated
		});
	}

	// --- WINDOW FUNCTIONS (after HAVING, before SELECT) ---
	// The rows they see: the rows after WHERE, or one per group after GROUP BY / HAVING.
	const windowExprs: WindowExpr[] = [
		...stmt.items.flatMap((i) => (i.kind === 'expr' ? windowsIn(i.expr) : [])),
		...stmt.orderBy.flatMap((o) => windowsIn(o.expr))
	];
	const windowResults = new Map<WindowExpr, Typed[]>();
	const unitCtx = (i: number, used?: Set<number>): EvalContext =>
		grouped ? groupCtx(groups[i], used) : rowCtx(rows[i].source, used, 'SELECT');
	/** Adds the window values of row (or group) i to a context. */
	const withWindow = (ctx: EvalContext, i: number): EvalContext =>
		windowExprs.length
			? {
					...ctx,
					window: (e) => {
						const r = windowResults.get(e);
						if (!r) return fail('window function calls cannot be nested');
						return r[i];
					}
				}
			: ctx;

	/** One window function over n rows: its value per row, and the order the rows are processed in. */
	function computeWindow(
		w: WindowExpr,
		n: number,
		ctxOf: (i: number) => EvalContext
	): { values: Typed[]; order: number[]; partitionOf: number[]; partitions: number } {
		const { fn, over } = w;
		if (fn.kind === 'agg' && fn.distinct) {
			fail(
				dialect === 'postgres'
					? 'DISTINCT is not implemented for window functions'
					: dialect === 'sqlite'
						? 'DISTINCT is not supported for window functions'
						: "This version of MySQL doesn't yet support '<window function>(DISTINCT ..)'"
			);
		}
		const values: Typed[] = Array(n).fill(T(null));
		// Partitions, in the order of their keys.
		const byKey = new Map<string, { keys: Cell[]; members: number[] }>();
		for (let i = 0; i < n; i++) {
			const keys = over.partitionBy.map((e) => out(evaluate(e, ctxOf(i)), dialect));
			const k = groupKey(keys, dialect);
			let p = byKey.get(k);
			if (!p) byKey.set(k, (p = { keys, members: [] }));
			p.members.push(i);
		}
		const parts = [...byKey.values()];
		parts.sort((a, b) => {
			for (let k = 0; k < a.keys.length; k++) {
				const x = a.keys[k];
				const y = b.keys[k];
				if (x === null || y === null) {
					if (x !== y) return x === null ? 1 : -1;
					continue;
				}
				const c = compareValues(x, y, dialect);
				if (c) return c;
			}
			return 0;
		});
		const order: number[] = [];
		const partitionOf: number[] = Array(n).fill(0);
		parts.forEach((part, pi) => {
			const sorted = sortRows(
				part.members.map((i) => ({ id: i, out: [] })),
				over.orderBy.map((o) => (r: OutRow) => out(evaluate(o.expr, ctxOf(r.id)), dialect)),
				over.orderBy,
				dialect
			);
			const idx = sorted.map((x) => x.r.id);
			const keys = sorted.map((x) => x.keys);
			const len = idx.length;
			const same = (a: number, b: number) =>
				keys[a].every((v, k) => {
					const x = keys[b][k];
					return v === null || x === null ? v === x : compareValues(v, x, dialect) === 0;
				});
			// Peers: rows with equal ORDER BY keys (without ORDER BY, all rows are peers).
			const firstPeer: number[] = [];
			const lastPeer: number[] = [];
			for (let p = 0; p < len; p++) firstPeer[p] = p > 0 && same(p, p - 1) ? firstPeer[p - 1] : p;
			for (let p = len - 1; p >= 0; p--)
				lastPeer[p] = p < len - 1 && same(p, p + 1) ? lastPeer[p + 1] : p;
			const bound = (b: FrameBound, p: number, isStart: boolean): number => {
				switch (b.kind) {
					case 'unboundedPreceding':
						return 0;
					case 'unboundedFollowing':
						return len - 1;
					case 'preceding':
						return p - b.n!;
					case 'following':
						return p + b.n!;
					case 'currentRow':
						if (over.frame?.unit === 'RANGE') return isStart ? firstPeer[p] : lastPeer[p];
						return p;
				}
			};
			// Default frame: with ORDER BY from the partition's start to the current row and its peers;
			// without ORDER BY the whole partition.
			const frame = (p: number): [number, number] => {
				if (!over.frame) return over.orderBy.length ? [0, lastPeer[p]] : [0, len - 1];
				return [
					Math.max(0, bound(over.frame.start, p, true)),
					Math.min(len - 1, bound(over.frame.end, p, false))
				];
			};
			let dense = 0;
			for (let p = 0; p < len; p++) {
				const i = idx[p];
				partitionOf[i] = pi;
				order.push(i);
				if (firstPeer[p] === p) dense++;
				values[i] = windowValue(fn, { p, len, idx, frame, firstPeer: firstPeer[p], dense }, ctxOf);
			}
		});
		return { values, order, partitionOf, partitions: parts.length };
	}

	/** The value of a window function at position p of its sorted partition. */
	function windowValue(
		fn: WindowExpr['fn'],
		at: {
			p: number;
			len: number;
			idx: number[];
			frame: (p: number) => [number, number];
			firstPeer: number;
			dense: number;
		},
		ctxOf: (i: number) => EvalContext
	): Typed {
		const { p, len, idx, frame } = at;
		const ctx = ctxOf(idx[p]);
		if (fn.kind === 'agg') {
			const [a, b] = frame(p);
			const inFrame = a <= b ? idx.slice(a, b + 1) : [];
			if (!fn.arg) return T(inFrame.length, true);
			const vals = inFrame.map((i) => evalTyped(fn.arg!, ctxOf(i))).filter((t) => t.v !== null);
			return aggregateValues(fn.name, vals, dialect);
		}
		const args = fn.args;
		const arity = (min: number, max = min) => {
			if (args.length < min || args.length > max) {
				fail(`${fn.name}() takes ${min === max ? min : `${min} to ${max}`} arguments`);
			}
		};
		switch (fn.name) {
			case 'ROW_NUMBER':
				arity(0);
				return T(p + 1, true);
			case 'RANK':
				arity(0);
				return T(at.firstPeer + 1, true);
			case 'DENSE_RANK':
				arity(0);
				return T(at.dense, true);
			case 'NTILE': {
				arity(1);
				const k = Number(evaluate(args[0], ctx));
				if (!Number.isInteger(k) || k <= 0) fail('argument of ntile must be greater than zero');
				const size = Math.floor(len / k);
				const big = len % k; // the first `big` buckets get one row more
				const cut = big * (size + 1);
				return T(
					p < cut ? Math.floor(p / (size + 1)) + 1 : big + Math.floor((p - cut) / size) + 1,
					true
				);
			}
			case 'LAG':
			case 'LEAD': {
				arity(1, 3);
				const k = args.length > 1 ? Number(evaluate(args[1], ctx)) : 1;
				const target = fn.name === 'LAG' ? p - k : p + k;
				if (target < 0 || target >= len) return args.length > 2 ? evalTyped(args[2], ctx) : T(null);
				return evalTyped(args[0], ctxOf(idx[target]));
			}
			case 'FIRST_VALUE':
			case 'LAST_VALUE': {
				arity(1);
				const [a, b] = frame(p);
				if (a > b) return T(null);
				return evalTyped(args[0], ctxOf(idx[fn.name === 'FIRST_VALUE' ? a : b]));
			}
		}
		return fail(`The visualiser doesn't know the window function ${fn.name}() yet`, 'unsupported');
	}

	if (windowExprs.length) {
		const used = new Set<number>();
		const n = grouped ? groups.length : rows.length;
		let first: ReturnType<typeof computeWindow> | undefined;
		for (const w of windowExprs) {
			const r = computeWindow(w, n, (i) => unitCtx(i, used));
			windowResults.set(w, r.values);
			first ??= r;
		}
		// Named after the SELECT alias if the item is just the window function, else its shortened text.
		const labels = windowExprs.map((w) => {
			const item = stmt.items.find((i) => i.kind === 'expr' && i.expr === w);
			if (item?.kind === 'expr' && item.alias) return item.alias;
			const text = textOf(w.span).replace(/\s+/g, ' ');
			return text.length > 24 ? `${text.slice(0, 22).trimEnd()} …` : text;
		});
		const baseCols: StepColumn[] = grouped
			? groupExprs.map((g, k) => ({
					name: g.kind === 'column' ? g.name : textOf(stmt.groupSpans[k]),
					kind: kindOf(groups.map((x) => x.keys[k]))
				}))
			: columnsWith(used);
		const cellsOf = (i: number): Cell[] => (grouped ? groups[i].keys : rows[i].source);
		const unitId = (i: number) => (grouped ? groups[i].id : rows[i].id);
		const w0 = windowExprs[0];
		const partitioned = w0.over.partitionBy.length > 0;
		// The window values first, next to the partition: the relation can be wide.
		const view: StepTable = {
			columns: [
				...windowExprs.map((w, k) => ({
					name: labels[k],
					kind: kindOf(windowResults.get(w)!.map((t) => out(t.v, dialect))),
					computed: true
				})),
				...baseCols
			],
			rows: first!.order.map((i) => ({
				id: unitId(i),
				cells: [...windowExprs.map((w) => out(windowResults.get(w)![i].v, dialect)), ...cellsOf(i)],
				group: partitioned ? first!.partitionOf[i] : undefined
			}))
		};
		push({
			kind: 'window',
			span: w0.span,
			view,
			out: view,
			window: {
				partitions: first!.partitions,
				ordered: w0.over.orderBy.length > 0,
				running: w0.fn.kind === 'agg' && w0.over.orderBy.length > 0 && !w0.over.frame,
				frame: !!w0.over.frame
			}
		});
	}

	// --- SELECT ---
	const used = new Set<number>();
	const outCols: StepColumn[] = [];
	/** Plain columns keep their type; computed ones get it from their values. */
	const srcInfo: (ColInfo | undefined)[] = [];
	const producers: ((ctx: EvalContext) => Typed)[] = [];
	for (const item of stmt.items) {
		if (item.kind === 'star') {
			if (item.table !== undefined && !qualifiers.includes(item.table)) {
				fail(
					dialect === 'postgres'
						? `missing FROM-clause entry for table "${item.table}"`
						: `no such table: ${item.table}`
				);
			}
			if (!stmt.from) {
				fail(
					dialect === 'postgres'
						? 'SELECT * with no tables specified is not valid'
						: dialect === 'sqlite'
							? 'no tables specified'
							: 'No tables used'
				);
			}
			cols.forEach((c, i) => {
				if (item.table !== undefined && c.qualifier !== item.table) return;
				if (grouped)
					checkGrouped({ kind: 'column', table: c.qualifier, name: c.name }, 'SELECT list');
				used.add(i);
				outCols.push({ ...c.step });
				srcInfo.push(c.info);
				producers.push((ctx) =>
					evalTyped({ kind: 'column', table: c.qualifier, name: c.name }, ctx)
				);
			});
			continue;
		}
		const e = item.expr;
		if (grouped) checkGrouped(e, 'SELECT list');
		const srcIndex = e.kind === 'column' ? resolve(e.table, e.name) : -1;
		const src = srcIndex >= 0 ? cols[srcIndex] : undefined;
		const name =
			item.alias ??
			(dialect === 'postgres'
				? (pgName(e) ?? '?column?')
				: e.kind === 'column'
					? e.name
					: textOf(item.span));
		outCols.push({
			name,
			kind: src ? src.step.kind : 'other',
			decimals: src?.step.decimals,
			computed: e.kind !== 'column',
			table: src?.step.table
		});
		srcInfo.push(src?.info);
		producers.push((ctx) => evalTyped(e, ctx));
	}

	const typedRows: Typed[][] = [];
	let outRows: OutRow[];
	let selectView: StepTable;
	const produce = (ctx: EvalContext, id: number, later: () => EvalContext): OutRow => {
		const typed = producers.map((p) => p(ctx));
		typedRows.push(typed);
		return { id, out: typed.map((t) => out(t.v, dialect)), ctx: later };
	};
	const [, selectCorrelated] = watchCorrelated(() => {
		if (grouped) {
			outRows = groups.map((g, i) =>
				produce(withWindow(groupCtx(g, used), i), g.id, () => withWindow(groupCtx(g), i))
			);
			selectView = { columns: columnsWith(used), rows: groupedRows() };
		} else {
			outRows = rows.map((r, i) =>
				produce(withWindow(rowCtx(r.source, used, 'SELECT'), i), r.id, () =>
					withWindow(rowCtx(r.source, undefined, 'ORDER BY'), i)
				)
			);
			// Evaluate once on an empty table too, so unknown columns are reported even without rows.
			if (rows.length === 0) producers.forEach((p) => p(rowCtx(nullRow(), used, 'SELECT')));
			selectView = {
				columns: columnsWith(used),
				rows: rows.map((r) => ({ id: r.id, cells: r.source }))
			};
		}
	});
	outRows = outRows!;
	outCols.forEach((c, i) => {
		if (c.kind === 'other') c.kind = kindOf(outRows.map((r) => r.out[i]));
	});
	const outInfo: ColInfo[] = outCols.map((_, i) => {
		if (srcInfo[i]) return srcInfo[i]!;
		const t = typedRows.find((row) => row[i].v !== null)?.[i] ?? typedRows[0]?.[i];
		return t ? infoOf(t, dialect) : { type: 'text' };
	});
	const project = (): StepTable => ({
		columns: outCols,
		rows: outRows.map((r) => ({ id: r.id, cells: r.out }))
	});
	push({
		kind: 'select',
		span: stmt.spans.select,
		view: selectView!,
		out: project(),
		groups: grouped ? groups.length : undefined,
		correlated: selectCorrelated
	});

	// --- DISTINCT ---
	if (stmt.distinct) {
		const seen = new Map<string, number>();
		const viewRows: StepRow[] = outRows.map((r) => {
			const key = groupKey(r.out, dialect === 'mysql' ? 'mysql' : 'postgres');
			const first = seen.get(key);
			if (first === undefined) {
				seen.set(key, r.id);
				return { id: r.id, cells: r.out, state: 'kept' };
			}
			return { id: r.id, cells: r.out, state: 'duplicate', duplicateOf: first };
		});
		outRows = outRows.filter((_, i) => viewRows[i].state === 'kept');
		push({
			kind: 'distinct',
			span: stmt.spans.select,
			view: { columns: outCols, rows: viewRows },
			out: project()
		});
	}

	// --- ORDER BY ---
	if (stmt.orderBy.length) {
		const extras: StepColumn[] = [];
		const extraKeys: number[] = [];
		const keyFns = stmt.orderBy.map((o, k) => {
			const e = o.expr;
			// ORDER BY 2 → second output column.
			if (e.kind === 'literal' && typeof e.value === 'number') {
				const i = e.value - 1;
				if (!Number.isInteger(e.value) || i < 0 || i >= outCols.length) {
					fail(`ORDER BY position ${e.value} is not in select list`);
				}
				return (r: OutRow) => r.out[i];
			}
			// A bare name that matches an output column (or alias) sorts by that column.
			if (e.kind === 'column' && e.table === undefined) {
				const i = outCols.findIndex((c) => c.name === e.name);
				if (i >= 0) return (r: OutRow) => r.out[i];
			}
			if (stmt.distinct) {
				fail('for SELECT DISTINCT, ORDER BY expressions must appear in select list');
			}
			if (grouped) checkGrouped(e, 'ORDER BY clause');
			const srcIndex = e.kind === 'column' ? resolve(e.table, e.name) : -1;
			const aggs = aggregatesIn(e);
			extras.push({
				name:
					e.kind === 'column'
						? e.name
						: e.kind === 'agg'
							? textOf(e.span)
							: aggs.length === 1 && sameExpr(aggs[0], e)
								? textOf(aggs[0].span)
								: '(sort key)',
				kind: srcIndex >= 0 ? cols[srcIndex].step.kind : 'other',
				decimals: srcIndex >= 0 ? cols[srcIndex].step.decimals : undefined,
				extra: true
			});
			extraKeys.push(k);
			return (r: OutRow) => out(evaluate(e, r.ctx!()), dialect);
		});
		const keyed = sortRows(outRows, keyFns, stmt.orderBy, dialect);
		extras.forEach((c, x) => {
			if (c.kind === 'other') c.kind = kindOf(keyed.map((k) => k.keys[extraKeys[x]]));
		});
		outRows = keyed.map((k) => k.r);
		push({
			kind: 'orderBy',
			span: stmt.spans.orderBy,
			view: {
				columns: [...outCols, ...extras],
				rows: keyed.map(({ r, keys }) => ({
					id: r.id,
					cells: [...r.out, ...extraKeys.map((k) => keys[k])]
				}))
			},
			out: project()
		});
	}

	// --- LIMIT / OFFSET ---
	if (stmt.limit !== undefined) {
		const r = limitStep(outRows, outCols, stmt.limit, stmt.offset);
		outRows = r.rows;
		push({
			kind: 'limit',
			span: stmt.spans.limit,
			view: r.view,
			out: project(),
			offset: stmt.offset
		});
	}

	return { steps, result: { table: project(), info: outInfo } };
}

/** The final result in the engines' format, for comparison in tests. */
export function asStatementResult(run: TeachRun): StatementResult {
	return {
		command: 'kind' in run.statement ? run.statement.kind.toUpperCase() : 'SELECT',
		columns: run.result.columns.map((c) => ({ name: c.name, kind: c.kind })),
		rows: run.result.rows.map((r) => r.cells),
		rowsAffected: null
	};
}
