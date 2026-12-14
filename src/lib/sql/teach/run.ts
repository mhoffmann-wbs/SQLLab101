// Runs a parsed query clause by clause in SQL's logical order and records each step for the visuals:
// FROM → WHERE → SELECT → DISTINCT → ORDER BY → LIMIT. Rows keep a stable `id` (their position in the
// source table) through every step, so the UI can animate them.
import type { TableDef } from '../dataset/types.ts';
import type { Cell, ColumnKind, Dialect, StatementResult } from '../types.ts';
import type { Expr, SelectStmt, Span } from './ast.ts';
import { compareValues, evaluate, type Lookup } from './evaluate.ts';
import { TeachError } from './lexer.ts';
import { parse } from './parser.ts';

export interface StepColumn {
	name: string;
	kind: ColumnKind;
	/** Fixed decimals for display (PostgreSQL prints NUMERIC(10,2) with two). */
	decimals?: number;
	/** Shown only to explain this step (e.g. a sort key that isn't in the SELECT list). */
	extra?: boolean;
	/** In a SELECT step's input: the column is read by the SELECT list. */
	used?: boolean;
	/** In a SELECT step's output: computed, not copied from a column. */
	computed?: boolean;
}

export type RowState = 'kept' | 'dropped' | 'duplicate';

export interface StepRow {
	id: number;
	cells: Cell[];
	state?: RowState;
	/** WHERE: what the condition gave for this row. */
	verdict?: boolean | null;
	/** DISTINCT: id of the earlier row this one duplicates. */
	duplicateOf?: number;
}

export interface StepTable {
	columns: StepColumn[];
	rows: StepRow[];
}

export type StepKind = 'from' | 'where' | 'select' | 'distinct' | 'orderBy' | 'limit';

export interface Step {
	kind: StepKind;
	/** The clause in the query text, for highlighting. */
	span?: Span;
	/** The table as this step explains it (annotated with row states, verdicts, used columns). */
	view: StepTable;
	/** What this step passes on. */
	out: StepTable;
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
	out: Cell[];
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
	return 'text';
}

/** Booleans print as 1/0 outside PostgreSQL. */
function out(v: Cell, dialect: Dialect): Cell {
	return typeof v === 'boolean' && dialect !== 'postgres' ? (v ? 1 : 0) : v;
}

export function runTeach(sql: string, opts: TeachOptions): TeachRun {
	const stmt = parse(sql);
	const { dialect } = opts;
	const table = opts.tables.find((t) => t.name === stmt.from.table);
	if (!table) {
		throw new TeachError(
			dialect === 'postgres'
				? `relation "${stmt.from.table}" does not exist`
				: `no such table: ${stmt.from.table}`,
			'runtime',
			stmt.spans.from?.start
		);
	}
	const qualifier = stmt.from.alias ?? stmt.from.table;
	const sourceCols: StepColumn[] = table.columns.map((c) => ({
		name: c.name,
		kind: KIND[c.type],
		decimals: c.type === 'decimal' && dialect !== 'sqlite' ? 2 : undefined
	}));

	const used = new Set<number>();
	const lookupIn =
		(row: Cell[]): Lookup =>
		(t, name) => {
			if (t !== undefined && t !== qualifier) {
				throw new TeachError(
					dialect === 'postgres'
						? `missing FROM-clause entry for table "${t}"`
						: `no such column: ${t}.${name}`,
					'runtime'
				);
			}
			const i = table.columns.findIndex((c) => c.name === name);
			if (i < 0) {
				throw new TeachError(
					dialect === 'postgres' ? `column "${name}" does not exist` : `no such column: ${name}`,
					'runtime'
				);
			}
			used.add(i);
			return { value: row[i], type: table.columns[i].type };
		};
	const evalOn = (e: Expr, row: Cell[]) => evaluate(e, { dialect, lookup: lookupIn(row) });

	const steps: Step[] = [];

	// FROM
	let rows: WorkRow[] = table.rows.map((r, id) => ({ id, source: [...r], out: [] }));
	const fromTable: StepTable = {
		columns: sourceCols,
		rows: rows.map((r) => ({ id: r.id, cells: r.source }))
	};
	steps.push({ kind: 'from', span: stmt.spans.from, view: fromTable, out: fromTable });

	// WHERE
	if (stmt.where) {
		const where = stmt.where;
		used.clear();
		const verdicts = rows.map((r) => {
			const v = evalOn(where, r.source);
			return v === null ? null : typeof v === 'boolean' ? v : Number(v) !== 0;
		});
		const view: StepTable = {
			columns: sourceCols.map((c, i) => ({ ...c, used: used.has(i) })),
			rows: rows.map((r, i) => ({
				id: r.id,
				cells: r.source,
				verdict: verdicts[i],
				state: verdicts[i] === true ? 'kept' : 'dropped'
			}))
		};
		rows = rows.filter((_, i) => verdicts[i] === true);
		steps.push({
			kind: 'where',
			span: stmt.spans.where,
			view,
			out: { columns: sourceCols, rows: rows.map((r) => ({ id: r.id, cells: r.source })) }
		});
	}

	// SELECT
	used.clear();
	const outCols: StepColumn[] = [];
	const producers: ((row: Cell[]) => Cell)[] = [];
	for (const item of stmt.items) {
		if (item.kind === 'star') {
			if (item.table !== undefined && item.table !== qualifier) {
				throw new TeachError(`missing FROM-clause entry for table "${item.table}"`, 'runtime');
			}
			table.columns.forEach((c, i) => {
				used.add(i);
				outCols.push({ ...sourceCols[i] });
				producers.push((row) => row[i]);
			});
			continue;
		}
		const e = item.expr;
		const isColumn = e.kind === 'column';
		const srcIndex = isColumn ? table.columns.findIndex((c) => c.name === e.name) : -1;
		// Without an alias the item's span is just the expression; SQLite/MySQL name the column after it.
		const text = sql.slice(item.span.start, item.span.end);
		const name =
			item.alias ??
			(isColumn
				? e.name
				: dialect === 'postgres'
					? e.kind === 'call'
						? e.name.toLowerCase()
						: '?column?'
					: text.trim());
		outCols.push({
			name,
			kind: 'other',
			decimals: srcIndex >= 0 ? sourceCols[srcIndex].decimals : undefined,
			computed: !isColumn
		});
		producers.push((row) => out(evalOn(e, row), dialect));
	}
	for (const r of rows) r.out = producers.map((p) => p(r.source));
	// Evaluate once on an empty table too, so unknown columns are reported even without rows.
	if (rows.length === 0 && table.rows.length > 0) producers.forEach((p) => p(table.rows[0]));
	outCols.forEach((c, i) => {
		if (c.kind === 'other') {
			const src = stmt.items[i]?.kind === 'expr' ? stmt.items[i] : undefined;
			const col =
				src?.kind === 'expr' && src.expr.kind === 'column'
					? sourceCols.find((s) => s.name === (src.expr as { name: string }).name)
					: undefined;
			c.kind = col?.kind ?? kindOf(rows.map((r) => r.out[i]));
		}
	});
	const selectView: StepTable = {
		columns: sourceCols.map((c, i) => ({ ...c, used: used.has(i) })),
		rows: rows.map((r) => ({ id: r.id, cells: r.source }))
	};
	const project = (): StepTable => ({
		columns: outCols,
		rows: rows.map((r) => ({ id: r.id, cells: r.out }))
	});
	steps.push({ kind: 'select', span: stmt.spans.select, view: selectView, out: project() });

	// DISTINCT
	if (stmt.distinct) {
		const seen = new Map<string, number>();
		const viewRows: StepRow[] = rows.map((r) => {
			const key = JSON.stringify(r.out);
			const first = seen.get(key);
			if (first === undefined) {
				seen.set(key, r.id);
				return { id: r.id, cells: r.out, state: 'kept' };
			}
			return { id: r.id, cells: r.out, state: 'duplicate', duplicateOf: first };
		});
		rows = rows.filter((_, i) => viewRows[i].state === 'kept');
		steps.push({
			kind: 'distinct',
			span: stmt.spans.select,
			view: { columns: outCols, rows: viewRows },
			out: project()
		});
	}

	// ORDER BY
	if (stmt.orderBy.length) {
		const extras: StepColumn[] = [];
		const keyFns = stmt.orderBy.map((o) => {
			const e = o.expr;
			// ORDER BY 2 → second output column.
			if (e.kind === 'literal' && typeof e.value === 'number') {
				const i = e.value - 1;
				if (!Number.isInteger(e.value) || i < 0 || i >= outCols.length) {
					throw new TeachError(`ORDER BY position ${e.value} is not in select list`, 'runtime');
				}
				return (r: WorkRow) => r.out[i];
			}
			// A bare name that matches an output column (or alias) sorts by that column.
			if (e.kind === 'column' && e.table === undefined) {
				const i = outCols.findIndex((c) => c.name === e.name);
				if (i >= 0) return (r: WorkRow) => r.out[i];
			}
			if (stmt.distinct) {
				throw new TeachError(
					'for SELECT DISTINCT, ORDER BY expressions must appear in select list',
					'runtime'
				);
			}
			const label = e.kind === 'column' ? e.name : '(sort key)';
			const srcIndex = e.kind === 'column' ? table.columns.findIndex((c) => c.name === e.name) : -1;
			extras.push({
				name: label,
				kind: srcIndex >= 0 ? sourceCols[srcIndex].kind : 'other',
				decimals: srcIndex >= 0 ? sourceCols[srcIndex].decimals : undefined,
				extra: true
			});
			return (r: WorkRow) => evalOn(e, r.source);
		});
		const keyed = rows.map((r) => ({ r, keys: keyFns.map((f) => f(r)) }));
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
		rows = keyed.map((k) => k.r);
		// The view shows the output columns plus any sort key that isn't among them.
		const extraIdx = stmt.orderBy
			.map((o, k) => ({ o, k }))
			.filter(({ o }) => {
				const e = o.expr;
				if (e.kind === 'literal') return false;
				return !(
					e.kind === 'column' &&
					e.table === undefined &&
					outCols.some((c) => c.name === e.name)
				);
			})
			.map(({ k }) => k);
		steps.push({
			kind: 'orderBy',
			span: stmt.spans.orderBy,
			view: {
				columns: [...outCols, ...extras],
				rows: keyed.map(({ r, keys }) => ({
					id: r.id,
					cells: [...r.out, ...extraIdx.map((k) => keys[k])]
				}))
			},
			out: project()
		});
	}

	// LIMIT / OFFSET
	if (stmt.limit !== undefined) {
		const from = stmt.offset ?? 0;
		const to = from + stmt.limit;
		const viewRows: StepRow[] = rows.map((r, i) => ({
			id: r.id,
			cells: r.out,
			state: i >= from && i < to ? 'kept' : 'dropped'
		}));
		rows = rows.slice(from, to);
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
