// Expression evaluation with SQL's three-valued logic and the dialect rules the engines differ on.
import type { ColType } from '../dataset/types.ts';
import type { Cell, Dialect } from '../types.ts';
import type { CastType, Expr, SubqueryExpr } from './ast.ts';
import { TeachError } from './lexer.ts';

/**
 * A column's type as the evaluator needs it: the declared type, and for decimals the number of
 * digits PostgreSQL/MySQL keep (NUMERIC(10,2) → 2; none for a computed AVG).
 */
export interface ColInfo {
	type: ColType;
	scale?: number;
}

/** Resolves a column reference to its value in the current row and the column's type. */
export type Lookup = (table: string | undefined, name: string) => { value: Cell } & ColInfo;

/** What a subquery returned: its rows, and the type of each column. */
export interface QueryValues {
	rows: Cell[][];
	info: ColInfo[];
}

/**
 * A value plus what the engines know about its type: `int` decides whether `/` divides whole numbers,
 * `scale` how PostgreSQL prints a NUMERIC value (14.90) when it is turned into text, `date` whether it
 * is a date (PostgreSQL adds days to it; MySQL turns it into 20240105 in arithmetic).
 */
export interface Typed {
	v: Cell;
	int: boolean;
	scale?: number;
	date?: boolean;
}
export const T = (v: Cell, int = false, scale?: number, date?: boolean): Typed => ({
	v,
	int,
	scale,
	date
});

export type AggExpr = Extract<Expr, { kind: 'agg' }>;

export interface EvalContext {
	dialect: Dialect;
	lookup: Lookup;
	/** Computes an aggregate over the current group; missing where aggregates aren't allowed. */
	aggregate?: (e: AggExpr) => Typed;
	/** Where aggregates aren't allowed, the clause for the error message (default: WHERE). */
	clause?: string;
	/** Runs a subquery (with the current row as its outer row). */
	query?: (e: SubqueryExpr) => QueryValues;
	/** A window function's value for the current row; missing where window functions aren't allowed. */
	window?: (e: WindowExpr) => Typed;
}

export type WindowExpr = Extract<Expr, { kind: 'window' }>;

type Truth = boolean | null;

export function truth(v: Cell): Truth {
	if (v === null) return null;
	if (typeof v === 'boolean') return v;
	if (typeof v === 'number') return v !== 0;
	// PostgreSQL rejects text as a condition; SQLite/MySQL convert it to a number (mostly 0).
	const n = Number(v);
	return Number.isNaN(n) ? false : n !== 0;
}

/** SQLite and MySQL read the number at the start of a text ('2024-03-01' → 2024, 'abc' → 0). */
function numericPrefix(s: string): number {
	const m = /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/.exec(s);
	return m ? Number(m[0]) : 0;
}

function toNumber(v: Cell, op: string, dialect: Dialect): number {
	if (typeof v === 'number') return v;
	if (typeof v === 'boolean') return v ? 1 : 0;
	if (v === null) return NaN;
	const n = Number(v);
	if (v.trim() === '' || Number.isNaN(n)) {
		if (dialect !== 'postgres') return numericPrefix(v);
		throw new TeachError(`Can't calculate “${op}” with the text '${v}'`, 'runtime');
	}
	return n;
}

/**
 * Compares two non-NULL values: negative, zero or positive. MySQL's default collation ignores case
 * ('berlin' = 'Berlin'); PostgreSQL and SQLite compare text exactly.
 */
export function compareValues(a: Cell, b: Cell, dialect?: Dialect): number {
	if (typeof a === 'boolean') a = a ? 1 : 0;
	if (typeof b === 'boolean') b = b ? 1 : 0;
	// A number compared with numeric text compares as numbers (column affinity / literal coercion).
	if (typeof a === 'number' && typeof b === 'string' && b.trim() !== '' && !Number.isNaN(Number(b)))
		b = Number(b);
	if (typeof b === 'number' && typeof a === 'string' && a.trim() !== '' && !Number.isNaN(Number(a)))
		a = Number(a);
	if (typeof a === 'number' && typeof b === 'number') return a - b;
	if (typeof a === 'number') return -1; // SQLite: numbers sort before text
	if (typeof b === 'number') return 1;
	const sa = dialect === 'mysql' ? String(a).toLowerCase() : String(a);
	const sb = dialect === 'mysql' ? String(b).toLowerCase() : String(b);
	return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function likeToRegExp(pattern: string, caseInsensitive: boolean): RegExp {
	let src = '';
	for (const ch of pattern) {
		if (ch === '%') src += '[\\s\\S]*';
		else if (ch === '_') src += '[\\s\\S]';
		else src += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	}
	return new RegExp(`^${src}$`, caseInsensitive ? 'i' : '');
}

/** Rounds away float noise (0.1 + 0.2 → 0.3), emulating exact decimal arithmetic. */
export function clean(n: number): number {
	return Math.round(n * 1e10) / 1e10;
}

/** Half away from zero on the exact decimal, as PostgreSQL and MySQL round NUMERIC. */
export function roundExact(value: number, digits: number): number {
	const f = 10 ** digits;
	const x = value * f;
	return clean((Math.sign(x) * Math.round(Math.abs(x) + 1e-9)) / f);
}

export function evaluate(e: Expr, ctx: EvalContext): Cell {
	return evalTyped(e, ctx).v;
}

export function evalTyped(e: Expr, ctx: EvalContext): Typed {
	switch (e.kind) {
		case 'literal':
			return T(e.value, typeof e.value === 'number' && Number.isInteger(e.value) && !e.decimal);
		case 'column': {
			const { value, ...info } = ctx.lookup(e.table, e.name);
			return typedValue(value, info, ctx.dialect);
		}
		case 'subquery': {
			const r = runSubquery(e, ctx);
			const width = r.info.length;
			if (width !== 1) {
				throw new TeachError(
					ctx.dialect === 'postgres'
						? 'subquery must return only one column'
						: ctx.dialect === 'sqlite'
							? `sub-select returns ${width} columns - expected 1`
							: 'Operand should contain 1 column(s)',
					'runtime'
				);
			}
			// SQLite quietly takes the first row; PostgreSQL and MySQL refuse more than one.
			if (r.rows.length > 1 && ctx.dialect !== 'sqlite') {
				throw new TeachError(
					ctx.dialect === 'postgres'
						? 'more than one row returned by a subquery used as an expression'
						: 'Subquery returns more than 1 row',
					'runtime'
				);
			}
			if (r.rows.length === 0) return T(null, r.info[0].type === 'int');
			return typedValue(r.rows[0][0], r.info[0], ctx.dialect);
		}
		case 'exists':
			return T(runSubquery(e, ctx).rows.length > 0);
		case 'inQuery': {
			const q = e.query;
			if (
				ctx.dialect === 'mysql' &&
				(q.limit !== undefined || q.selects.some((s) => s.limit !== undefined))
			) {
				throw new TeachError(
					"This version of MySQL doesn't yet support 'LIMIT & IN/ALL/ANY/SOME subquery'",
					'runtime'
				);
			}
			const v = evaluate(e.expr, ctx);
			const r = runSubquery(e, ctx);
			if (r.info.length !== 1) {
				throw new TeachError(
					ctx.dialect === 'postgres'
						? 'subquery has too many columns'
						: ctx.dialect === 'sqlite'
							? `sub-select returns ${r.info.length} columns - expected 1`
							: 'Operand should contain 1 column(s)',
					'runtime'
				);
			}
			const res = inList(
				v,
				r.rows.map((row) => row[0]),
				ctx.dialect
			);
			return T(e.not ? not3(res) : res);
		}
		case 'unary': {
			const x = evalTyped(e.expr, ctx);
			if (e.op === 'NOT') {
				const t = truth(x.v);
				return T(t === null ? null : !t);
			}
			return T(x.v === null ? null : -toNumber(x.v, '-', ctx.dialect), x.int, x.scale);
		}
		case 'binary':
			return binary(e.op, e.left, e.right, ctx);
		case 'isNull': {
			const isNull = evaluate(e.expr, ctx) === null;
			return T(e.not ? !isNull : isNull);
		}
		case 'between': {
			const v = evaluate(e.expr, ctx);
			const lo = evaluate(e.low, ctx);
			const hi = evaluate(e.high, ctx);
			const geLo = v === null || lo === null ? null : compareValues(v, lo, ctx.dialect) >= 0;
			const leHi = v === null || hi === null ? null : compareValues(v, hi, ctx.dialect) <= 0;
			const r = and3(geLo, leHi);
			return T(e.not ? not3(r) : r);
		}
		case 'in': {
			const v = evaluate(e.expr, ctx);
			const r =
				v === null
					? null
					: inList(
							v,
							e.list.map((item) => evaluate(item, ctx)),
							ctx.dialect
						);
			return T(e.not ? not3(r) : r);
		}
		case 'like': {
			if (e.ilike && ctx.dialect !== 'postgres') {
				throw new TeachError('ILIKE exists only in PostgreSQL', 'runtime');
			}
			const v = evalTyped(e.expr, ctx);
			const p = evaluate(e.pattern, ctx);
			if (v.v === null || p === null) return T(null);
			// LIKE is case-sensitive only in PostgreSQL (SQLite: ASCII letters; MySQL: default collation).
			const ci = e.ilike || ctx.dialect !== 'postgres';
			const r = likeToRegExp(String(p), ci).test(text(v, ctx.dialect));
			return T(e.not ? !r : r);
		}
		case 'call':
			return call(e.name, e.args, ctx);
		case 'case': {
			const operand = e.operand ? evaluate(e.operand, ctx) : undefined;
			for (const w of e.whens) {
				const hit = e.operand
					? (() => {
							const x = evaluate(w.when, ctx);
							return (
								operand !== null && x !== null && compareValues(operand!, x, ctx.dialect) === 0
							);
						})()
					: truth(evaluate(w.when, ctx)) === true;
				if (hit) return evalTyped(w.then, ctx);
			}
			return e.else ? evalTyped(e.else, ctx) : T(null);
		}
		case 'cast':
			if (e.colon && ctx.dialect !== 'postgres') {
				throw new TeachError(
					ctx.dialect === 'sqlite'
						? 'unrecognized token: ":"'
						: 'You have an error in your SQL syntax near "::". Use CAST(… AS …)',
					'runtime'
				);
			}
			return cast(evalTyped(e.expr, ctx), e.type, ctx.dialect);
		case 'extract': {
			if (ctx.dialect === 'sqlite') {
				throw new TeachError(
					'near "FROM": syntax error (SQLite has no EXTRACT; use strftime)',
					'runtime'
				);
			}
			const v = evaluate(e.expr, ctx);
			if (v === null) return T(null);
			const d = parseDate(String(v), ctx.dialect);
			const part = e.field === 'YEAR' ? d.y : e.field === 'MONTH' ? d.m : d.d;
			return T(part, true);
		}
		case 'dateLiteral':
			if (ctx.dialect === 'sqlite') throw new TeachError('no such column: DATE', 'runtime');
			parseDate(e.value, ctx.dialect);
			return T(e.value, false, undefined, true);
		case 'currentDate':
			return T(new Date().toISOString().slice(0, 10), false, undefined, true);
		case 'default':
			throw new TeachError('DEFAULT is only allowed in INSERT … VALUES', 'syntax');
		case 'interval':
			throw new TeachError(
				ctx.dialect === 'mysql'
					? 'INTERVAL works inside DATE_ADD() and DATE_SUB()'
					: "The visualiser can't show INTERVAL here",
				ctx.dialect === 'mysql' ? 'runtime' : 'unsupported'
			);
		case 'window': {
			if (ctx.window) return ctx.window(e);
			const fn = e.fn.name;
			throw new TeachError(
				ctx.dialect === 'postgres'
					? `window functions are not allowed in ${ctx.clause ?? 'WHERE'}`
					: ctx.dialect === 'sqlite'
						? `misuse of window function ${fn.toLowerCase()}()`
						: `You cannot use the window function '${fn.toLowerCase()}' in this context.'`,
				'runtime'
			);
		}
		case 'agg':
			if (ctx.aggregate) return ctx.aggregate(e);
			throw new TeachError(
				ctx.dialect === 'sqlite'
					? `misuse of aggregate: ${e.name}()`
					: ctx.dialect === 'mysql'
						? 'Invalid use of group function'
						: `aggregate functions are not allowed in ${ctx.clause ?? 'WHERE'}`,
				'runtime'
			);
	}
}

/** A stored value with the type information of its column. */
export function typedValue(value: Cell, info: ColInfo, dialect: Dialect): Typed {
	switch (info.type) {
		case 'int':
			return T(value, true);
		case 'date':
			return T(value, false, undefined, true);
		case 'decimal':
			// SQLite stores 15.00 in a NUMERIC column as the integer 15; PostgreSQL keeps NUMERIC(10,2).
			if (dialect === 'sqlite')
				return T(value, typeof value === 'number' && Number.isInteger(value));
			return T(value, false, info.scale);
		default:
			return T(value);
	}
}

function runSubquery(e: SubqueryExpr, ctx: EvalContext): QueryValues {
	if (!ctx.query) throw new TeachError("The visualiser can't run a subquery here", 'unsupported');
	return ctx.query(e);
}

/** x IN (a, b, …): TRUE if one is equal, else NULL if one is NULL, else FALSE. */
function inList(v: Cell, list: Cell[], dialect: Dialect): Truth {
	if (v === null) return null;
	let r: Truth = false;
	for (const x of list) {
		if (x === null) r = null;
		else if (compareValues(v, x, dialect) === 0) return true;
	}
	return r;
}

function and3(a: Truth, b: Truth): Truth {
	if (a === false || b === false) return false;
	if (a === null || b === null) return null;
	return true;
}
function or3(a: Truth, b: Truth): Truth {
	if (a === true || b === true) return true;
	if (a === null || b === null) return null;
	return false;
}
function not3(a: Truth): Truth {
	return a === null ? null : !a;
}

// --- dates (ISO strings 'YYYY-MM-DD') ---

interface Ymd {
	y: number;
	m: number;
	d: number;
}

function parseDate(s: string, dialect: Dialect): Ymd {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
	const ok = m && !Number.isNaN(Date.UTC(+m[1], +m[2] - 1, +m[3]));
	if (!m || !ok) {
		throw new TeachError(
			dialect === 'postgres'
				? `invalid input syntax for type date: "${s}"`
				: `Incorrect date value: '${s}'`,
			'runtime'
		);
	}
	return { y: +m[1], m: +m[2], d: +m[3] };
}
function iso(t: number): string {
	return new Date(t).toISOString().slice(0, 10);
}
function dayNumber(s: string, dialect: Dialect): number {
	const { y, m, d } = parseDate(s, dialect);
	return Date.UTC(y, m - 1, d) / 86_400_000;
}
function addDays(s: string, n: number, dialect: Dialect): string {
	return iso((dayNumber(s, dialect) + n) * 86_400_000);
}
/** Months/years: SQLite lets Jan 31 + 1 month overflow into March; PostgreSQL and MySQL clamp. */
function addMonths(s: string, n: number, dialect: Dialect): string {
	const { y, m, d } = parseDate(s, dialect);
	if (dialect === 'sqlite') return iso(Date.UTC(y, m - 1 + n, d));
	const last = new Date(Date.UTC(y, m + n, 0)).getUTCDate();
	return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}
/** MySQL uses a date as the number 20240105 in arithmetic. */
function mysqlDateNumber(s: string): number {
	return Number(s.slice(0, 10).replace(/-/g, ''));
}

function binary(op: string, l: Expr, r: Expr, ctx: EvalContext): Typed {
	if (op === 'AND') return T(and3(truth(evaluate(l, ctx)), truth(evaluate(r, ctx))));
	if (op === 'OR') return T(or3(truth(evaluate(l, ctx)), truth(evaluate(r, ctx))));
	if (op === '||' && ctx.dialect === 'mysql') {
		throw new TeachError('In MySQL, || means OR. Use CONCAT() to join texts.', 'runtime');
	}
	const x = evalTyped(l, ctx);
	const y = evalTyped(r, ctx);
	const { dialect } = ctx;
	// PostgreSQL: date ± whole number of days, date − date = days between.
	if (dialect === 'postgres' && (x.date || y.date) && (op === '+' || op === '-')) {
		if (x.v === null || y.v === null) return T(null, x.date && y.date);
		if (x.date && y.date && op === '-') {
			return T(dayNumber(String(x.v), dialect) - dayNumber(String(y.v), dialect), true);
		}
		const [dateSide, other] = x.date ? [x, y] : [y, x];
		if (!other.int || (op === '-' && y.date) || (x.date && y.date)) {
			throw new TeachError(
				`operator does not exist: date ${op} ${other.date ? 'date' : 'numeric'}`,
				'runtime'
			);
		}
		const n = toNumber(other.v, op, dialect);
		return T(addDays(String(dateSide.v), op === '+' ? n : -n, dialect), false, undefined, true);
	}
	const num = (t: Typed) =>
		dialect === 'mysql' && t.date && typeof t.v === 'string'
			? mysqlDateNumber(t.v)
			: toNumber(t.v, op, dialect);
	const a = x.v;
	const b = y.v;
	const int =
		(x.int || (dialect === 'mysql' && !!x.date)) && (y.int || (dialect === 'mysql' && !!y.date));
	// PostgreSQL/MySQL calculate with exact decimals; SQLite with binary floats, noise included.
	const tidy = (n: number) => (dialect === 'sqlite' ? n : clean(n));
	const scale = Math.max(x.scale ?? 0, y.scale ?? 0) || undefined;
	if (a === null || b === null) return T(null, int);
	switch (op) {
		case '=':
			return T(compareValues(a, b, dialect) === 0);
		case '<>':
			return T(compareValues(a, b, dialect) !== 0);
		case '<':
			return T(compareValues(a, b, dialect) < 0);
		case '<=':
			return T(compareValues(a, b, dialect) <= 0);
		case '>':
			return T(compareValues(a, b, dialect) > 0);
		case '>=':
			return T(compareValues(a, b, dialect) >= 0);
		case '||':
			return T(text(x, dialect) + text(y, dialect));
		case '+':
			return T(tidy(num(x) + num(y)), int, scale);
		case '-':
			return T(tidy(num(x) - num(y)), int, scale);
		case '*':
			return T(tidy(num(x) * num(y)), int);
		case '/':
		case '%': {
			const n = num(x);
			const d = num(y);
			if (d === 0) {
				if (dialect === 'postgres') throw new TeachError('division by zero', 'runtime');
				return T(null); // SQLite and MySQL return NULL
			}
			if (op === '%') return T(tidy(n % d), int);
			// Whole numbers divide to a whole number in PostgreSQL and SQLite (cut towards zero).
			if (dialect !== 'mysql' && int) return T(Math.trunc(n / d), true);
			return T(tidy(n / d));
		}
	}
	throw new TeachError(`Unknown operator ${op}`, 'unsupported');
}

/** How a value turns into text when concatenated or cast. */
function text(x: Typed, dialect: Dialect): string {
	const v = x.v;
	if (typeof v === 'boolean')
		return dialect === 'postgres' ? (v ? 'true' : 'false') : v ? '1' : '0';
	if (typeof v === 'number' && x.scale !== undefined && dialect !== 'sqlite')
		return v.toFixed(x.scale);
	return String(v);
}

// --- CAST ---

const MYSQL_CAST_TYPES = new Set([
	'SIGNED',
	'UNSIGNED',
	'DECIMAL',
	'CHAR',
	'DATE',
	'REAL',
	'FLOAT',
	'DOUBLE'
]);

function cast(x: Typed, type: CastType, dialect: Dialect): Typed {
	if (dialect === 'mysql' && !MYSQL_CAST_TYPES.has(type.name)) {
		const hint = type.base === 'int' ? 'SIGNED' : type.base === 'text' ? 'CHAR' : 'DECIMAL';
		throw new TeachError(
			`MySQL's CAST doesn't accept ${type.name}; write ${hint} instead`,
			'runtime'
		);
	}
	if (dialect === 'postgres' && (type.name === 'SIGNED' || type.name === 'UNSIGNED')) {
		throw new TeachError(`type "${type.name.toLowerCase()}" does not exist`, 'runtime');
	}
	const v = x.v;
	if (v === null) return T(null, type.base === 'int', type.scale, type.base === 'date');
	switch (type.base) {
		case 'int': {
			if (dialect === 'sqlite') {
				// SQLite cuts off the decimals and reads text up to the first non-digit.
				const n = typeof v === 'string' ? numericPrefix(v) : toNumber(v, 'CAST', dialect);
				return T(Math.trunc(n), true);
			}
			if (typeof v === 'string' && !/^\s*[+-]?\d+(\.\d+)?\s*$/.test(v)) {
				if (dialect === 'mysql') return T(Math.trunc(numericPrefix(v)), true);
				throw new TeachError(`invalid input syntax for type integer: "${v}"`, 'runtime');
			}
			if (typeof v === 'string' && v.includes('.')) {
				if (dialect === 'postgres') {
					throw new TeachError(`invalid input syntax for type integer: "${v}"`, 'runtime');
				}
				return T(Math.trunc(Number(v)), true);
			}
			// PostgreSQL and MySQL round a decimal to the nearest whole number (half away from zero).
			return T(roundExact(toNumber(v, 'CAST', dialect), 0), true);
		}
		case 'text':
			return T(text(x, dialect));
		case 'decimal': {
			if (dialect === 'sqlite') {
				// NUMERIC affinity: numeric text becomes a number; a whole number is stored as an integer.
				const n = typeof v === 'string' ? Number(v) : toNumber(v, 'CAST', dialect);
				if (typeof v === 'string' && (v.trim() === '' || Number.isNaN(n))) return T(v);
				return T(n, Number.isInteger(n));
			}
			const n = toNumber(v, 'CAST', dialect);
			if (Number.isNaN(n)) {
				throw new TeachError(`invalid input syntax for type numeric: "${v}"`, 'runtime');
			}
			// MySQL's DECIMAL without a scale is DECIMAL(10,0).
			const scale = type.scale ?? (dialect === 'mysql' ? 0 : x.scale);
			return T(scale === undefined ? n : roundExact(n, scale), false, scale);
		}
		case 'real':
			return T(toNumber(v, 'CAST', dialect));
		case 'date':
			// SQLite has no date type: DATE gets NUMERIC affinity, so '2024-01-05' becomes 2024.
			if (dialect === 'sqlite') {
				return T(typeof v === 'string' ? numericPrefix(v) : v, true);
			}
			parseDate(String(v), dialect);
			return T(String(v).slice(0, 10), false, undefined, true);
	}
}

// --- functions ---

function noSuchFunction(name: string, dialect: Dialect): never {
	throw new TeachError(
		dialect === 'postgres'
			? `function ${name.toLowerCase()}() does not exist`
			: dialect === 'sqlite'
				? `no such function: ${name}`
				: `FUNCTION ${name.toLowerCase()} does not exist`,
		'runtime'
	);
}

function call(name: string, argExprs: Expr[], ctx: EvalContext): Typed {
	const { dialect } = ctx;
	const only = (...dialects: Dialect[]) => {
		if (!dialects.includes(dialect)) noSuchFunction(name, dialect);
	};
	// DATE_ADD(d, INTERVAL n DAY) takes the interval apart before evaluating.
	if (name === 'DATE_ADD' || name === 'DATE_SUB') {
		only('mysql');
		const iv = argExprs[1];
		if (argExprs.length !== 2 || iv.kind !== 'interval') {
			throw new TeachError(`${name}() needs a date and an INTERVAL`, 'runtime');
		}
		const d = evaluate(argExprs[0], ctx);
		const n = evaluate(iv.value, ctx);
		if (d === null || n === null) return T(null);
		const k = toNumber(n, name, dialect) * (name === 'DATE_SUB' ? -1 : 1);
		const s = String(d);
		const r =
			iv.unit === 'DAY'
				? addDays(s, k, dialect)
				: addMonths(s, iv.unit === 'YEAR' ? 12 * k : k, dialect);
		return T(r, false, undefined, true);
	}
	const typed = argExprs.map((a) => evalTyped(a, ctx));
	const args = typed.map((t) => t.v);
	const arity = (min: number, max = min) => {
		if (args.length < min || args.length > max) {
			throw new TeachError(
				`${name}() takes ${min === max ? min : `${min} to ${max}`} arguments`,
				'runtime'
			);
		}
	};
	const str = (i: number) => text(typed[i], dialect);
	const nul = (n: number) => args.slice(0, n).some((a) => a === null);
	switch (name) {
		case 'UPPER':
		case 'LOWER': {
			arity(1);
			if (args[0] === null) return T(null);
			return T(name === 'UPPER' ? str(0).toUpperCase() : str(0).toLowerCase());
		}
		case 'LENGTH':
			arity(1);
			if (args[0] === null) return T(null, true);
			// MySQL's LENGTH counts bytes (ü is 2); CHAR_LENGTH counts characters.
			return T(
				dialect === 'mysql' ? new TextEncoder().encode(str(0)).length : [...str(0)].length,
				true
			);
		case 'CHAR_LENGTH':
			only('postgres', 'mysql');
			arity(1);
			return T(args[0] === null ? null : [...str(0)].length, true);
		case 'SUBSTR':
		case 'SUBSTRING': {
			arity(2, 3);
			if (nul(args.length)) return T(null);
			const chars = [...str(0)];
			let start = toNumber(args[1], name, dialect);
			const len = args.length === 3 ? toNumber(args[2], name, dialect) : undefined;
			if (len !== undefined && len < 0) {
				if (dialect === 'postgres') {
					throw new TeachError('negative substring length not allowed', 'runtime');
				}
				return T('');
			}
			if (start < 0 && dialect !== 'postgres') start = chars.length + start + 1;
			else if (start === 0 && dialect === 'mysql') return T('');
			const end = len === undefined ? Infinity : start + len;
			return T(chars.slice(Math.max(start, 1) - 1, Math.max(end, 1) - 1).join(''));
		}
		case 'LEFT':
		case 'RIGHT': {
			only('postgres', 'mysql');
			arity(2);
			if (nul(2)) return T(null);
			const chars = [...str(0)];
			const n = toNumber(args[1], name, dialect);
			return T(
				(name === 'LEFT' ? chars.slice(0, n) : chars.slice(Math.max(chars.length - n, 0))).join('')
			);
		}
		case 'TRIM':
		case 'LTRIM':
		case 'RTRIM': {
			arity(1);
			if (args[0] === null) return T(null);
			const s = str(0);
			return T(
				name === 'TRIM'
					? s.replace(/^ +| +$/g, '')
					: name === 'LTRIM'
						? s.replace(/^ +/, '')
						: s.replace(/ +$/, '')
			);
		}
		case 'REPLACE': {
			arity(3);
			if (nul(3)) return T(null);
			const from = str(1);
			return T(from === '' ? str(0) : str(0).split(from).join(str(2)));
		}
		case 'INSTR':
		case 'STRPOS': {
			if (name === 'INSTR') only('sqlite', 'mysql');
			else only('postgres');
			arity(2);
			if (nul(2)) return T(null, true);
			const s = str(0);
			const i = s.indexOf(str(1));
			return T(i < 0 ? 0 : [...s.slice(0, i)].length + 1, true);
		}
		case 'ABS':
			arity(1);
			return T(
				args[0] === null ? null : Math.abs(toNumber(args[0], name, dialect)),
				typed[0].int,
				typed[0].scale
			);
		case 'ROUND': {
			arity(1, 2);
			if (args[0] === null || (args.length === 2 && args[1] === null)) return T(null);
			const digits = args.length === 2 ? toNumber(args[1], name, dialect) : 0;
			const value = toNumber(args[0], name, dialect);
			// Half away from zero in both, but on different numbers: PostgreSQL and MySQL round the exact
			// decimal (26.775 → 26.78); SQLite rounds the binary float, which is 26.77499… (→ 26.77).
			// toFixed works on the exact binary value too, so it matches SQLite.
			if (dialect === 'sqlite' && digits >= 0) return T(Number(value.toFixed(digits)));
			return T(
				roundExact(value, digits),
				typed[0].int,
				typed[0].int ? undefined : Math.max(digits, 0)
			);
		}
		case 'CEIL':
		case 'CEILING':
		case 'FLOOR': {
			arity(1);
			if (args[0] === null) return T(null);
			const n = toNumber(args[0], name, dialect);
			const r = name === 'FLOOR' ? Math.floor(n) : Math.ceil(n);
			return T(r, typed[0].int || dialect === 'mysql');
		}
		case 'MOD': {
			arity(2);
			if (nul(2)) return T(null);
			const d = toNumber(args[1], name, dialect);
			if (d === 0) {
				if (dialect === 'postgres') throw new TeachError('division by zero', 'runtime');
				return T(null);
			}
			return T(clean(toNumber(args[0], name, dialect) % d), typed[0].int && typed[1].int);
		}
		case 'POWER':
		case 'POW':
			if (name === 'POW') only('sqlite', 'mysql');
			arity(2);
			if (nul(2)) return T(null);
			return T(toNumber(args[0], name, dialect) ** toNumber(args[1], name, dialect));
		case 'SQRT':
			arity(1);
			if (args[0] === null) return T(null);
			return T(Math.sqrt(toNumber(args[0], name, dialect)));
		case 'COALESCE':
		case 'IFNULL': {
			if (name === 'IFNULL') {
				only('sqlite', 'mysql');
				arity(2);
			}
			if (args.length === 0)
				throw new TeachError('COALESCE() needs at least one argument', 'runtime');
			const first = typed.find((t) => t.v !== null);
			return first ?? T(null);
		}
		case 'NULLIF':
			arity(2);
			if (args[0] !== null && args[1] !== null && compareValues(args[0], args[1], dialect) === 0) {
				return T(null);
			}
			return typed[0];
		case 'CONCAT':
			// MySQL: any NULL makes the whole result NULL. PostgreSQL/SQLite skip NULLs.
			if (dialect === 'mysql' && args.some((a) => a === null)) return T(null);
			return T(
				typed
					.filter((t) => t.v !== null)
					.map((t) => text(t, dialect))
					.join('')
			);
		// --- dates ---
		case 'STRFTIME': {
			only('sqlite');
			arity(2, 3);
			if (nul(2)) return T(null);
			let s = String(args[1]);
			if (args.length === 3) {
				const shifted = sqliteDate(s, [args[2]]);
				if (shifted === null) return T(null);
				s = shifted;
			}
			const { y, m, d } = parseDate(s, dialect);
			const pad = (n: number, w = 2) => String(n).padStart(w, '0');
			return T(
				String(args[0]).replace(/%([YmdjF%])/g, (_, f: string) =>
					f === 'Y'
						? pad(y, 4)
						: f === 'm'
							? pad(m)
							: f === 'd'
								? pad(d)
								: f === 'F'
									? `${pad(y, 4)}-${pad(m)}-${pad(d)}`
									: f === 'j'
										? pad(dayNumber(s, dialect) - Date.UTC(y, 0, 1) / 86_400_000 + 1, 3)
										: '%'
				)
			);
		}
		case 'DATE': {
			if (dialect !== 'sqlite') {
				// DATE(x) is a cast in PostgreSQL and takes the date part in MySQL.
				arity(1);
				if (args[0] === null) return T(null);
				parseDate(String(args[0]), dialect);
				return T(String(args[0]).slice(0, 10), false, undefined, true);
			}
			if (args.length === 0)
				throw new TeachError('wrong number of arguments to function date()', 'runtime');
			if (args[0] === null) return T(null);
			return T(sqliteDate(String(args[0]), args.slice(1)));
		}
		case 'JULIANDAY': {
			only('sqlite');
			arity(1);
			if (args[0] === null) return T(null);
			return T(dayNumber(String(args[0]), dialect) + 2440587.5);
		}
		case 'YEAR':
		case 'MONTH':
		case 'DAY': {
			only('mysql');
			arity(1);
			if (args[0] === null) return T(null);
			const d = parseDate(String(args[0]), dialect);
			return T(name === 'YEAR' ? d.y : name === 'MONTH' ? d.m : d.d, true);
		}
		case 'DATEDIFF': {
			only('mysql');
			arity(2);
			if (nul(2)) return T(null);
			return T(dayNumber(String(args[0]), dialect) - dayNumber(String(args[1]), dialect), true);
		}
	}
	throw new TeachError(`The visualiser doesn't know the function ${name}() yet`, 'unsupported');
}

/** SQLite's date(value, modifier…): '+7 days', '-1 month', 'start of month', … NULL if invalid. */
function sqliteDate(value: string, modifiers: Cell[]): string | null {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
	if (!m) return null;
	let s = `${m[1]}-${m[2]}-${m[3]}`;
	for (const mod of modifiers) {
		if (mod === null) return null;
		const t = String(mod).trim().toLowerCase();
		const n = /^([+-]?\d+(?:\.\d+)?) +(day|month|year)s?$/.exec(t);
		if (n) {
			const k = Number(n[1]);
			s =
				n[2] === 'day'
					? addDays(s, k, 'sqlite')
					: addMonths(s, n[2] === 'year' ? 12 * k : k, 'sqlite');
		} else if (t === 'start of month') s = s.slice(0, 8) + '01';
		else if (t === 'start of year') s = s.slice(0, 5) + '01-01';
		else return null;
	}
	return s;
}
