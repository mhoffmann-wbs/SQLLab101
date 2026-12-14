// Runs a parsed query clause by clause in SQL's logical order and records each step for the visuals:
// FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT. Rows keep a stable
// `id` (their position in the first table; rows a join adds get new ids) through every step, so the
// UI can animate them. After grouping, a group carries the id of its first row.
import type { ColType, TableDef } from '../dataset/types.ts';
import type { Cell, ColumnKind, Dialect, StatementResult } from '../types.ts';
import {
	aggregatesIn,
	children,
	sameExpr,
	type CastType,
	type Expr,
	type SelectStmt,
	type Span,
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
	type EvalContext,
	type Typed
} from './evaluate.ts';
import { TeachError } from './lexer.ts';
import { parse } from './parser.ts';

export interface StepColumn {
	name: string;
	kind: ColumnKind;
	/** Fixed decimals for display (PostgreSQL prints NUMERIC(10,2) with two). */
	decimals?: number;
	/** Shown only to explain this step (e.g. a sort key that isn't in the SELECT list). */
	extra?: boolean;
	/** In a step's input: the column is read by this clause. */
	used?: boolean;
	/** In a SELECT step's output: computed, not copied from a column. */
	computed?: boolean;
	/** With joins: the table (alias) the column comes from. */
	table?: string;
}

/** kept/dropped: WHERE, HAVING, LIMIT, JOIN; padded: an outer join kept the row and filled NULLs. */
export type RowState = 'kept' | 'dropped' | 'duplicate' | 'padded';

export interface StepRow {
	id: number;
	cells: Cell[];
	state?: RowState;
	/** WHERE / HAVING: what the condition gave for this row or group. */
	verdict?: boolean | null;
	/** DISTINCT: id of the earlier row this one duplicates. */
	duplicateOf?: number;
	/** GROUP BY: which group (0, 1, …) the row belongs to. */
	group?: number;
}

export interface StepTable {
	columns: StepColumn[];
	rows: StepRow[];
}

export type StepKind =
	'from' | 'join' | 'where' | 'groupBy' | 'having' | 'select' | 'distinct' | 'orderBy' | 'limit';

export interface Step {
	kind: StepKind;
	/** The clause in the query text, for highlighting. */
	span?: Span;
	/** The table as this step explains it (annotated with row states, verdicts, used columns). */
	view: StepTable;
	/** What this step passes on. */
	out: StepTable;
	/** JOIN: which kind, and the table it adds. */
	join?: { type: 'inner' | 'left' | 'right' | 'full' | 'cross'; table: string };
	/** GROUP BY / HAVING: how many groups. */
	groups?: number;
}

export interface TeachRun {
	stmt: SelectStmt;
	steps: Step[];
	result: StepTable;
}

export interface TeachOptions {
	dialect: Dialect;
	tables: TableDef[];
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
	ctx: () => EvalContext;
}

/** A column of the working relation (all tables of FROM and JOIN side by side). */
interface RelCol {
	qualifier: string;
	table: TableDef;
	name: string;
	type: ColType;
	step: StepColumn;
}

const KIND: Record<string, ColumnKind> = {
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
		default:
			return undefined;
	}
}
function pgTypeName(t: CastType): string {
	return PG_TYPE_NAMES[t.name] ?? t.name.toLowerCase();
}

/** Grouping key: equal values (MySQL: case-insensitively) land in the same group. */
function groupKey(values: Cell[], dialect: Dialect): string {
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

export function runTeach(sql: string, opts: TeachOptions): TeachRun {
	const stmt = parse(sql);
	const { dialect } = opts;
	const fail = (
		message: string,
		kind: TeachError['kind'] = 'runtime',
		position?: number
	): never => {
		throw new TeachError(message, kind, position);
	};
	const textOf = (span: Span) => sql.slice(span.start, span.end).trim();
	const multi = stmt.joins.length > 0;

	// --- the working relation ---
	const cols: RelCol[] = [];
	const qualifiers: string[] = [];
	function addTable(ref: TableRef, position?: number): TableDef {
		const table = opts.tables.find((t) => t.name === ref.table);
		if (!table) {
			fail(
				dialect === 'postgres'
					? `relation "${ref.table}" does not exist`
					: dialect === 'sqlite'
						? `no such table: ${ref.table}`
						: `Table '${ref.table}' doesn't exist`,
				'runtime',
				position
			);
		}
		const q = ref.alias ?? ref.table;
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
		for (const c of table!.columns) {
			cols.push({
				qualifier: q,
				table: table!,
				name: c.name,
				type: c.type,
				step: {
					name: c.name,
					kind: KIND[c.type],
					decimals: c.type === 'decimal' && dialect !== 'sqlite' ? 2 : undefined,
					table: multi ? q : undefined
				}
			});
		}
		return table!;
	}
	function resolve(t: string | undefined, name: string): number {
		if (t !== undefined && !qualifiers.includes(t)) {
			fail(
				dialect === 'postgres'
					? `missing FROM-clause entry for table "${t}"`
					: dialect === 'sqlite'
						? `no such column: ${t}.${name}`
						: `Unknown column '${t}.${name}' in 'field list'`
			);
		}
		const hits: number[] = [];
		cols.forEach((c, i) => {
			if (c.name === name && (t === undefined || c.qualifier === t)) hits.push(i);
		});
		if (hits.length === 0) {
			const full = t ? `${t}.${name}` : name;
			fail(
				dialect === 'postgres'
					? `column ${t ? full : `"${name}"`} does not exist`
					: dialect === 'sqlite'
						? `no such column: ${full}`
						: `Unknown column '${full}' in 'field list'`
			);
		}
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
	const lookupIn =
		(row: Cell[], used?: Set<number>): EvalContext['lookup'] =>
		(t, name) => {
			const i = resolve(t, name);
			used?.add(i);
			return { value: row[i] ?? null, type: cols[i].type };
		};
	const rowCtx = (row: Cell[], used?: Set<number>, clause?: string): EvalContext => ({
		dialect,
		lookup: lookupIn(row, used),
		clause
	});
	const columnsWith = (used?: Set<number>): StepColumn[] =>
		cols.map((c, i) => ({ ...c.step, used: used ? used.has(i) : undefined }));

	const steps: Step[] = [];

	// --- FROM ---
	const first = addTable(stmt.from, stmt.spans.from?.start);
	let rows: WorkRow[] = first.rows.map((r, id) => ({ id, source: [...r] }));
	let nextId = rows.length;
	const relation = (): StepTable => ({
		columns: columnsWith(),
		rows: rows.map((r) => ({ id: r.id, cells: r.source }))
	});
	steps.push({ kind: 'from', span: stmt.spans.from, view: relation(), out: relation() });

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
		const right = addTable(j, j.span.start);
		const used = new Set<number>();
		const nullsLeft: Cell[] = Array(leftWidth).fill(null);
		const nullsRight: Cell[] = Array(right.columns.length).fill(null);
		const kept: WorkRow[] = [];
		const viewRows: StepRow[] = [];
		const matchedRight = new Set<number>();
		const outer = (side: 'left' | 'right') => j.type === 'full' || j.type === side;
		for (const l of rows) {
			let matches = 0;
			right.rows.forEach((rr, ri) => {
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
		if (j.on && (rows.length === 0 || right.rows.length === 0)) {
			evaluate(j.on, rowCtx(Array(cols.length).fill(null), used, 'JOIN conditions'));
		}
		if (j.type !== 'cross') {
			right.rows.forEach((rr, ri) => {
				if (matchedRight.has(ri)) return;
				const source = [...nullsLeft, ...rr];
				const id = nextId++;
				if (outer('right')) kept.push({ id, source });
				viewRows.push({ id, cells: source, state: outer('right') ? 'padded' : 'dropped' });
			});
		}
		rows = kept;
		steps.push({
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
		const verdicts = rows.map((r) => truth(evaluate(where, rowCtx(r.source, used, 'WHERE'))));
		if (rows.length === 0) evaluate(where, rowCtx(nullRow(), used, 'WHERE'));
		const view: StepTable = {
			columns: columnsWith(used),
			rows: rows.map((r, i) => ({
				id: r.id,
				cells: r.source,
				verdict: verdicts[i],
				state: verdicts[i] === true ? 'kept' : 'dropped'
			}))
		};
		rows = rows.filter((_, i) => verdicts[i] === true);
		steps.push({ kind: 'where', span: stmt.spans.where, view, out: relation() });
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
			const gc = cols[gi];
			const c = cols[i];
			const pk = c.table.primaryKey;
			return gc.qualifier === c.qualifier && pk.length === 1 && pk[0] === gc.name;
		});
	}
	function checkGrouped(e: Expr, where: string) {
		if (dialect === 'sqlite') return;
		if (groupExprs.some((g) => sameExpr(g, e))) return;
		if (e.kind === 'agg') return;
		if (e.kind === 'column') {
			const i = resolve(e.table, e.name);
			if (groupedColumn(i)) return;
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
			steps.push({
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
			if (!e.arg) return T(g.rows.length, true);
			let vals = g.rows
				.map((r) =>
					evalTyped(e.arg!, { dialect, lookup: lookupIn(r.source, used), aggregate: nested })
				)
				.filter((t) => t.v !== null);
			if (g.rows.length === 0)
				evalTyped(e.arg, { dialect, lookup: lookupIn(nullRow(), used), aggregate: nested });
			if (e.distinct) {
				const seen = new Set<string>();
				vals = vals.filter((t) => {
					const k = groupKey([t.v], dialect);
					if (seen.has(k)) return false;
					seen.add(k);
					return true;
				});
			}
			const nums = () => vals.map((t) => (typeof t.v === 'number' ? t.v : Number(t.v)));
			switch (e.name) {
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
						if (!best || (e.name === 'MIN' ? c < 0 : c > 0)) best = t;
					}
					return best ?? T(null);
				}
			}
		};
	}
	const groupCtx = (g: Group, used?: Set<number>): EvalContext => ({
		dialect,
		lookup: lookupIn(representative(g), used),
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
		const results = groups.map((g) => {
			const ctx = groupCtx(g);
			return {
				g,
				verdict: truth(evaluate(having, ctx)),
				values: aggs.map((a) => out(evalTyped(a, ctx).v, dialect))
			};
		});
		const columns: StepColumn[] = [
			...groupExprs.map((g, k) => ({
				name: g.kind === 'column' ? g.name : textOf(stmt.groupSpans[k]),
				kind: kindOf(groups.map((x) => x.keys[k]))
			})),
			...aggs.map((a, k) => ({
				name: textOf(a.span),
				kind: kindOf(results.map((r) => r.values[k])),
				computed: true
			}))
		];
		const view: StepTable = {
			columns,
			rows: results.map(({ g, verdict, values }) => ({
				id: g.id,
				cells: [...g.keys, ...values],
				verdict,
				state: verdict === true ? 'kept' : 'dropped'
			}))
		};
		groups = results.filter((r) => r.verdict === true).map((r) => r.g);
		steps.push({
			kind: 'having',
			span: stmt.spans.having,
			view,
			out: { columns: columnsWith(), rows: groupedRows() },
			groups: results.length
		});
	}

	// --- SELECT ---
	const used = new Set<number>();
	const outCols: StepColumn[] = [];
	const producers: ((ctx: EvalContext) => Cell)[] = [];
	for (const item of stmt.items) {
		if (item.kind === 'star') {
			if (item.table !== undefined && !qualifiers.includes(item.table)) {
				fail(
					dialect === 'postgres'
						? `missing FROM-clause entry for table "${item.table}"`
						: `no such table: ${item.table}`
				);
			}
			cols.forEach((c, i) => {
				if (item.table !== undefined && c.qualifier !== item.table) return;
				if (grouped)
					checkGrouped({ kind: 'column', table: c.qualifier, name: c.name }, 'SELECT list');
				used.add(i);
				outCols.push({ ...c.step });
				producers.push((ctx) => ctx.lookup(c.qualifier, c.name).value);
			});
			continue;
		}
		const e = item.expr;
		if (grouped) checkGrouped(e, 'SELECT list');
		const srcIndex = e.kind === 'column' ? resolve(e.table, e.name) : -1;
		const name =
			item.alias ??
			(dialect === 'postgres'
				? (pgName(e) ?? '?column?')
				: e.kind === 'column'
					? e.name
					: textOf(item.span));
		outCols.push({
			name,
			kind: srcIndex >= 0 ? cols[srcIndex].step.kind : 'other',
			decimals: srcIndex >= 0 ? cols[srcIndex].step.decimals : undefined,
			computed: e.kind !== 'column',
			table: srcIndex >= 0 ? cols[srcIndex].step.table : undefined
		});
		producers.push((ctx) => out(evaluate(e, ctx), dialect));
	}

	let outRows: OutRow[];
	let selectView: StepTable;
	if (grouped) {
		outRows = groups.map((g) => ({
			id: g.id,
			out: producers.map((p) => p(groupCtx(g, used))),
			ctx: () => groupCtx(g)
		}));
		selectView = { columns: columnsWith(used), rows: groupedRows() };
	} else {
		outRows = rows.map((r) => ({
			id: r.id,
			out: producers.map((p) => p(rowCtx(r.source, used, 'SELECT'))),
			ctx: () => rowCtx(r.source, undefined, 'ORDER BY')
		}));
		// Evaluate once on an empty table too, so unknown columns are reported even without rows.
		if (rows.length === 0) producers.forEach((p) => p(rowCtx(nullRow(), used, 'SELECT')));
		selectView = {
			columns: columnsWith(used),
			rows: rows.map((r) => ({ id: r.id, cells: r.source }))
		};
	}
	outCols.forEach((c, i) => {
		if (c.kind === 'other') c.kind = kindOf(outRows.map((r) => r.out[i]));
	});
	const project = (): StepTable => ({
		columns: outCols,
		rows: outRows.map((r) => ({ id: r.id, cells: r.out }))
	});
	steps.push({
		kind: 'select',
		span: stmt.spans.select,
		view: selectView,
		out: project(),
		groups: grouped ? groups.length : undefined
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
		steps.push({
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
			return (r: OutRow) => out(evaluate(e, r.ctx()), dialect);
		});
		const keyed = outRows.map((r) => ({ r, keys: keyFns.map((f) => f(r)) }));
		extras.forEach((c, x) => {
			if (c.kind === 'other') c.kind = kindOf(keyed.map((k) => k.keys[extraKeys[x]]));
		});
		keyed.sort((a, b) => {
			for (let k = 0; k < stmt.orderBy.length; k++) {
				const o = stmt.orderBy[k];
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
		outRows = keyed.map((k) => k.r);
		steps.push({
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
		const from = stmt.offset ?? 0;
		const to = from + stmt.limit;
		const viewRows: StepRow[] = outRows.map((r, i) => ({
			id: r.id,
			cells: r.out,
			state: i >= from && i < to ? 'kept' : 'dropped'
		}));
		outRows = outRows.slice(from, to);
		steps.push({
			kind: 'limit',
			span: stmt.spans.limit,
			view: { columns: outCols, rows: viewRows },
			out: project()
		});
	}

	return { stmt, steps, result: project() };
}

/** The final result in the engines' format, for comparison in tests. */
export function asStatementResult(run: TeachRun): StatementResult {
	return {
		command: 'SELECT',
		columns: run.result.columns.map((c) => ({ name: c.name, kind: c.kind })),
		rows: run.result.rows.map((r) => r.cells),
		rowsAffected: null
	};
}
