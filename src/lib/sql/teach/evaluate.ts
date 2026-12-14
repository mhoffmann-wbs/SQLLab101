// Expression evaluation with SQL's three-valued logic and the dialect rules the engines differ on.
import type { ColType } from '../dataset/types.ts';
import type { Cell, Dialect } from '../types.ts';
import type { Expr } from './ast.ts';
import { TeachError } from './lexer.ts';

/** Resolves a column reference to its value in the current row and the column's declared type. */
export type Lookup = (table: string | undefined, name: string) => { value: Cell; type: ColType };

/**
 * A value plus what the engines know about its type: `int` decides whether `/` divides whole numbers,
 * `scale` how PostgreSQL prints a NUMERIC column (14.90) when it is turned into text.
 */
interface Typed {
	v: Cell;
	int: boolean;
	scale?: number;
}
const T = (v: Cell, int = false, scale?: number): Typed => ({ v, int, scale });

export interface EvalContext {
	dialect: Dialect;
	lookup: Lookup;
}

type Truth = boolean | null;

function truth(v: Cell): Truth {
	if (v === null) return null;
	if (typeof v === 'boolean') return v;
	if (typeof v === 'number') return v !== 0;
	// PostgreSQL rejects text as a condition; SQLite/MySQL convert it to a number (mostly 0).
	const n = Number(v);
	return Number.isNaN(n) ? false : n !== 0;
}

function toNumber(v: Cell, op: string): number {
	if (typeof v === 'number') return v;
	if (typeof v === 'boolean') return v ? 1 : 0;
	const n = Number(v);
	if (v === '' || Number.isNaN(n)) {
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
function clean(n: number): number {
	return Math.round(n * 1e10) / 1e10;
}

export function evaluate(e: Expr, ctx: EvalContext): Cell {
	return ev(e, ctx).v;
}

function ev(e: Expr, ctx: EvalContext): Typed {
	switch (e.kind) {
		case 'literal':
			return T(e.value, typeof e.value === 'number' && Number.isInteger(e.value) && !e.decimal);
		case 'column': {
			const { value, type } = ctx.lookup(e.table, e.name);
			if (type === 'int') return T(value, true);
			if (type === 'decimal') {
				// SQLite stores 15.00 in a NUMERIC column as the integer 15; PostgreSQL keeps NUMERIC(10,2).
				if (ctx.dialect === 'sqlite')
					return T(value, typeof value === 'number' && Number.isInteger(value));
				return T(value, false, 2);
			}
			return T(value);
		}
		case 'unary': {
			const x = ev(e.expr, ctx);
			if (e.op === 'NOT') {
				const t = truth(x.v);
				return T(t === null ? null : !t);
			}
			return T(x.v === null ? null : -toNumber(x.v, '-'), x.int, x.scale);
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
			let r: Truth = false;
			if (v === null) r = null;
			else {
				for (const item of e.list) {
					const x = evaluate(item, ctx);
					if (x === null) r = r === true ? true : null;
					else if (compareValues(v, x, ctx.dialect) === 0) {
						r = true;
						break;
					}
				}
			}
			return T(e.not ? not3(r) : r);
		}
		case 'like': {
			if (e.ilike && ctx.dialect !== 'postgres') {
				throw new TeachError('ILIKE exists only in PostgreSQL', 'runtime');
			}
			const v = ev(e.expr, ctx);
			const p = evaluate(e.pattern, ctx);
			if (v.v === null || p === null) return T(null);
			// LIKE is case-sensitive only in PostgreSQL (SQLite: ASCII letters; MySQL: default collation).
			const ci = e.ilike || ctx.dialect !== 'postgres';
			const r = likeToRegExp(String(p), ci).test(text(v, ctx.dialect));
			return T(e.not ? !r : r);
		}
		case 'call':
			return call(e.name, e.args, ctx);
	}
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

function binary(op: string, l: Expr, r: Expr, ctx: EvalContext): Typed {
	if (op === 'AND') return T(and3(truth(evaluate(l, ctx)), truth(evaluate(r, ctx))));
	if (op === 'OR') return T(or3(truth(evaluate(l, ctx)), truth(evaluate(r, ctx))));
	if (op === '||' && ctx.dialect === 'mysql') {
		throw new TeachError('In MySQL, || means OR. Use CONCAT() to join texts.', 'runtime');
	}
	const x = ev(l, ctx);
	const y = ev(r, ctx);
	const a = x.v;
	const b = y.v;
	const int = x.int && y.int;
	// PostgreSQL/MySQL calculate with exact decimals; SQLite with binary floats, noise included.
	const tidy = (n: number) => (ctx.dialect === 'sqlite' ? n : clean(n));
	if (a === null || b === null) return T(null, int);
	switch (op) {
		case '=':
			return T(compareValues(a, b, ctx.dialect) === 0);
		case '<>':
			return T(compareValues(a, b, ctx.dialect) !== 0);
		case '<':
			return T(compareValues(a, b, ctx.dialect) < 0);
		case '<=':
			return T(compareValues(a, b, ctx.dialect) <= 0);
		case '>':
			return T(compareValues(a, b, ctx.dialect) > 0);
		case '>=':
			return T(compareValues(a, b, ctx.dialect) >= 0);
		case '||':
			return T(text(x, ctx.dialect) + text(y, ctx.dialect));
		case '+':
			return T(tidy(toNumber(a, op) + toNumber(b, op)), int);
		case '-':
			return T(tidy(toNumber(a, op) - toNumber(b, op)), int);
		case '*':
			return T(tidy(toNumber(a, op) * toNumber(b, op)), int);
		case '/':
		case '%': {
			const n = toNumber(a, op);
			const d = toNumber(b, op);
			if (d === 0) {
				if (ctx.dialect === 'postgres') throw new TeachError('division by zero', 'runtime');
				return T(null); // SQLite and MySQL return NULL
			}
			if (op === '%') return T(tidy(n % d), int);
			// Whole numbers divide to a whole number in PostgreSQL and SQLite (cut towards zero).
			if (ctx.dialect !== 'mysql' && int) return T(Math.trunc(n / d), true);
			return T(tidy(n / d));
		}
	}
	throw new TeachError(`Unknown operator ${op}`, 'unsupported');
}

/** How a value turns into text when concatenated. */
function text(x: Typed, dialect: Dialect): string {
	const v = x.v;
	if (typeof v === 'boolean')
		return dialect === 'postgres' ? (v ? 'true' : 'false') : v ? '1' : '0';
	if (typeof v === 'number' && x.scale !== undefined && dialect !== 'sqlite')
		return v.toFixed(x.scale);
	return String(v);
}

function call(name: string, argExprs: Expr[], ctx: EvalContext): Typed {
	const typed = argExprs.map((a) => ev(a, ctx));
	const args = typed.map((t) => t.v);
	const arity = (min: number, max = min) => {
		if (args.length < min || args.length > max) {
			throw new TeachError(
				`${name}() takes ${min === max ? min : `${min} or ${max}`} arguments`,
				'runtime'
			);
		}
	};
	switch (name) {
		case 'UPPER':
		case 'LOWER': {
			arity(1);
			if (args[0] === null) return T(null);
			const s = text(typed[0], ctx.dialect);
			return T(name === 'UPPER' ? s.toUpperCase() : s.toLowerCase());
		}
		case 'LENGTH':
			arity(1);
			return T(args[0] === null ? null : [...text(typed[0], ctx.dialect)].length, true);
		case 'ABS':
			arity(1);
			return T(
				args[0] === null ? null : Math.abs(toNumber(args[0], name)),
				typed[0].int,
				typed[0].scale
			);
		case 'ROUND': {
			arity(1, 2);
			if (args[0] === null || (args.length === 2 && args[1] === null)) return T(null);
			const digits = args.length === 2 ? toNumber(args[1], name) : 0;
			const value = toNumber(args[0], name);
			// Half away from zero in both, but on different numbers: PostgreSQL and MySQL round the exact
			// decimal (26.775 → 26.78); SQLite rounds the binary float, which is 26.77499… (→ 26.77).
			// toFixed works on the exact binary value too, so it matches SQLite.
			if (ctx.dialect === 'sqlite' && digits >= 0) return T(Number(value.toFixed(digits)));
			const f = 10 ** digits;
			const x = value * f;
			return T(clean((Math.sign(x) * Math.round(Math.abs(x) + 1e-9)) / f));
		}
		case 'COALESCE': {
			if (args.length === 0)
				throw new TeachError('COALESCE() needs at least one argument', 'runtime');
			const first = typed.find((t) => t.v !== null);
			return first ?? T(null);
		}
		case 'CONCAT':
			// MySQL: any NULL makes the whole result NULL. PostgreSQL/SQLite skip NULLs.
			if (ctx.dialect === 'mysql' && args.some((a) => a === null)) return T(null);
			return T(
				typed
					.filter((t) => t.v !== null)
					.map((t) => text(t, ctx.dialect))
					.join('')
			);
	}
	throw new TeachError(`The visualiser doesn't know the function ${name}() yet`, 'unsupported');
}
