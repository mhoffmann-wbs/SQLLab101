// Recursive-descent parser for the teaching subset. Precedence follows PostgreSQL:
// OR < AND < NOT < comparison/IS/BETWEEN/IN/LIKE < || < + - < * / % < unary minus.
import type { BinaryOp, Expr, OrderItem, SelectItem, SelectStmt } from './ast.ts';
import { TeachError, tokenize, type Token } from './lexer.ts';

/** Clauses that are valid SQL but come in later chapters. */
const LATER: Record<string, string> = {
	JOIN: 'JOIN',
	INNER: 'JOIN',
	LEFT: 'JOIN',
	RIGHT: 'JOIN',
	FULL: 'JOIN',
	CROSS: 'JOIN',
	GROUP: 'GROUP BY',
	HAVING: 'HAVING',
	UNION: 'UNION',
	INTERSECT: 'INTERSECT',
	EXCEPT: 'EXCEPT',
	WITH: 'WITH',
	OVER: 'window functions',
	CASE: 'CASE',
	CAST: 'CAST',
	EXISTS: 'EXISTS',
	INSERT: 'INSERT',
	UPDATE: 'UPDATE',
	DELETE: 'DELETE',
	CREATE: 'CREATE',
	DROP: 'DROP',
	ALTER: 'ALTER'
};

const RESERVED = new Set([
	'SELECT',
	'FROM',
	'WHERE',
	'ORDER',
	'BY',
	'LIMIT',
	'OFFSET',
	'AND',
	'OR',
	'NOT',
	'AS',
	'DISTINCT',
	'ALL',
	'IS',
	'NULL',
	'TRUE',
	'FALSE',
	'IN',
	'BETWEEN',
	'LIKE',
	'ILIKE',
	'ASC',
	'DESC',
	'NULLS',
	...Object.keys(LATER)
]);

const AGGREGATES = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);

export function parse(sql: string): SelectStmt {
	const tokens = tokenize(sql);
	let pos = 0;

	const peek = (offset = 0): Token => tokens[Math.min(pos + offset, tokens.length - 1)];
	const next = (): Token => tokens[pos++];
	const isWord = (w: string, offset = 0) =>
		peek(offset).type === 'word' && peek(offset).value === w;
	const isOp = (o: string) => peek().type === 'op' && peek().value === o;

	function fail(message: string, t = peek()): never {
		throw new TeachError(message, 'syntax', t.start);
	}
	function later(t: Token): never {
		throw new TeachError(`The visualiser can't show ${LATER[t.value]} yet`, 'unsupported', t.start);
	}
	function expectWord(w: string): Token {
		if (!isWord(w)) {
			if (peek().type === 'word' && LATER[peek().value]) later(peek());
			fail(`Expected ${w} here`);
		}
		return next();
	}
	function expectOp(o: string): Token {
		if (!isOp(o)) fail(`Expected “${o}” here`);
		return next();
	}
	function name(): string {
		const t = peek();
		if (t.type === 'quoted') return next().value;
		if (t.type === 'word' && !RESERVED.has(t.value)) return next().value.toLowerCase();
		if (t.type === 'word' && LATER[t.value]) later(t);
		return fail(
			t.type === 'eof' ? 'The query ends too early' : `Expected a name, found “${t.raw}”`
		);
	}

	// --- expressions ---
	function expr(): Expr {
		return or();
	}
	function or(): Expr {
		let left = and();
		while (isWord('OR')) {
			next();
			left = { kind: 'binary', op: 'OR', left, right: and() };
		}
		return left;
	}
	function and(): Expr {
		let left = not();
		while (isWord('AND')) {
			next();
			left = { kind: 'binary', op: 'AND', left, right: not() };
		}
		return left;
	}
	function not(): Expr {
		if (isWord('NOT')) {
			next();
			return { kind: 'unary', op: 'NOT', expr: not() };
		}
		return comparison();
	}
	function comparison(): Expr {
		const left = concat();
		const t = peek();
		if (t.type === 'op' && ['=', '<>', '!=', '<', '<=', '>', '>='].includes(t.value)) {
			next();
			const op = (t.value === '!=' ? '<>' : t.value) as BinaryOp;
			return { kind: 'binary', op, left, right: concat() };
		}
		if (isWord('IS')) {
			next();
			const negated = isWord('NOT') ? (next(), true) : false;
			expectWord('NULL');
			return { kind: 'isNull', expr: left, not: negated };
		}
		const negated = isWord('NOT') && ['BETWEEN', 'IN', 'LIKE', 'ILIKE'].includes(peek(1).value);
		if (negated) next();
		if (isWord('BETWEEN')) {
			next();
			const low = concat();
			expectWord('AND');
			return { kind: 'between', expr: left, low, high: concat(), not: negated };
		}
		if (isWord('IN')) {
			next();
			expectOp('(');
			if (isWord('SELECT')) {
				throw new TeachError(
					"The visualiser can't show subqueries yet",
					'unsupported',
					peek().start
				);
			}
			const list = [concat()];
			while (isOp(',')) {
				next();
				list.push(concat());
			}
			expectOp(')');
			return { kind: 'in', expr: left, list, not: negated };
		}
		if (isWord('LIKE') || isWord('ILIKE')) {
			const ilike = next().value === 'ILIKE';
			return { kind: 'like', expr: left, pattern: concat(), not: negated, ilike };
		}
		return left;
	}
	function concat(): Expr {
		let left = additive();
		while (isOp('||')) {
			next();
			left = { kind: 'binary', op: '||', left, right: additive() };
		}
		return left;
	}
	function additive(): Expr {
		let left = multiplicative();
		while (isOp('+') || isOp('-')) {
			const op = next().value as BinaryOp;
			left = { kind: 'binary', op, left, right: multiplicative() };
		}
		return left;
	}
	function multiplicative(): Expr {
		let left = unary();
		while (isOp('*') || isOp('/') || isOp('%')) {
			const op = next().value as BinaryOp;
			left = { kind: 'binary', op, left, right: unary() };
		}
		return left;
	}
	function unary(): Expr {
		if (isOp('-')) {
			next();
			const inner = unary();
			if (inner.kind === 'literal' && typeof inner.value === 'number') {
				return { kind: 'literal', value: -inner.value, decimal: inner.decimal };
			}
			return { kind: 'unary', op: '-', expr: inner };
		}
		if (isOp('+')) {
			next();
			return unary();
		}
		return primary();
	}
	function primary(): Expr {
		const t = peek();
		if (t.type === 'number') {
			next();
			return { kind: 'literal', value: Number(t.value), decimal: t.value.includes('.') };
		}
		if (t.type === 'string') {
			next();
			return { kind: 'literal', value: t.value };
		}
		if (isOp('(')) {
			next();
			if (isWord('SELECT')) {
				throw new TeachError("The visualiser can't show subqueries yet", 'unsupported', t.start);
			}
			const inner = expr();
			expectOp(')');
			return inner;
		}
		if (t.type === 'word') {
			if (t.value === 'NULL') return (next(), { kind: 'literal', value: null });
			if (t.value === 'TRUE') return (next(), { kind: 'literal', value: true });
			if (t.value === 'FALSE') return (next(), { kind: 'literal', value: false });
			if (LATER[t.value]) later(t);
			if (peek(1).type === 'op' && peek(1).value === '(') {
				if (AGGREGATES.has(t.value)) {
					throw new TeachError(
						"The visualiser can't show aggregate functions yet",
						'unsupported',
						t.start
					);
				}
				next();
				next();
				const args: Expr[] = [];
				if (!isOp(')')) {
					args.push(expr());
					while (isOp(',')) {
						next();
						args.push(expr());
					}
				}
				expectOp(')');
				return { kind: 'call', name: t.value, args };
			}
		}
		if (t.type === 'word' || t.type === 'quoted') {
			const first = name();
			if (isOp('.')) {
				next();
				return { kind: 'column', table: first, name: name() };
			}
			return { kind: 'column', name: first };
		}
		if (t.type === 'eof') fail('The query ends too early');
		return fail(`Unexpected “${t.raw}”`);
	}

	// --- statement ---
	const spans: SelectStmt['spans'] = {};
	if (peek().type === 'word' && LATER[peek().value]) later(peek());
	const selectTok = expectWord('SELECT');
	let distinct = false;
	if (isWord('DISTINCT')) {
		next();
		distinct = true;
	} else if (isWord('ALL')) next();

	const items: SelectItem[] = [];
	do {
		if (items.length) next(); // the comma
		const start = peek().start;
		if (isOp('*')) {
			next();
			items.push({ kind: 'star', span: { start, end: tokens[pos - 1].end } });
			continue;
		}
		if (
			(peek().type === 'word' || peek().type === 'quoted') &&
			peek(1).value === '.' &&
			peek(2).value === '*'
		) {
			const table = name();
			next();
			next();
			items.push({ kind: 'star', table, span: { start, end: tokens[pos - 1].end } });
			continue;
		}
		const e = expr();
		let alias: string | undefined;
		if (isWord('AS')) {
			next();
			alias = name();
		} else if (
			peek().type === 'quoted' ||
			(peek().type === 'word' && !RESERVED.has(peek().value))
		) {
			alias = name();
		}
		items.push({ kind: 'expr', expr: e, alias, span: { start, end: tokens[pos - 1].end } });
	} while (isOp(','));
	spans.select = { start: selectTok.start, end: tokens[pos - 1].end };

	if (!isWord('FROM')) {
		if (peek().type === 'eof' || isOp(';')) {
			throw new TeachError('The visualiser needs a FROM clause', 'unsupported', peek().start);
		}
		fail(`Expected FROM or a comma here, found “${peek().raw}”`);
	}
	const fromTok = next();
	const table = name();
	let alias: string | undefined;
	if (isWord('AS')) {
		next();
		alias = name();
	} else if (peek().type === 'word' && !RESERVED.has(peek().value)) {
		alias = name();
	}
	if (isOp(',')) {
		throw new TeachError(
			"The visualiser can't show several tables in FROM yet",
			'unsupported',
			peek().start
		);
	}
	spans.from = { start: fromTok.start, end: tokens[pos - 1].end };

	let where: Expr | undefined;
	if (isWord('WHERE')) {
		const start = next().start;
		where = expr();
		spans.where = { start, end: tokens[pos - 1].end };
	}

	const orderBy: OrderItem[] = [];
	if (isWord('ORDER')) {
		const start = next().start;
		expectWord('BY');
		do {
			if (orderBy.length) next();
			const e = expr();
			let desc = false;
			if (isWord('DESC')) {
				next();
				desc = true;
			} else if (isWord('ASC')) next();
			let nulls: OrderItem['nulls'];
			if (isWord('NULLS')) {
				next();
				if (isWord('FIRST')) nulls = 'first';
				else if (isWord('LAST')) nulls = 'last';
				else fail('Expected FIRST or LAST after NULLS');
				next();
			}
			orderBy.push({ expr: e, desc, nulls });
		} while (isOp(','));
		spans.orderBy = { start, end: tokens[pos - 1].end };
	}

	let limit: number | undefined;
	let offset: number | undefined;
	if (isWord('LIMIT')) {
		const start = next().start;
		if (peek().type !== 'number') fail('LIMIT needs a whole number');
		limit = Number(next().value);
		if (isOp(',')) {
			throw new TeachError(
				'LIMIT offset, count is MySQL/SQLite shorthand; write LIMIT count OFFSET offset',
				'unsupported',
				peek().start
			);
		}
		if (isWord('OFFSET')) {
			next();
			if (peek().type !== 'number') fail('OFFSET needs a whole number');
			offset = Number(next().value);
		}
		spans.limit = { start, end: tokens[pos - 1].end };
	}

	if (isOp(';')) next();
	if (peek().type !== 'eof') {
		if (peek().type === 'word' && LATER[peek().value]) later(peek());
		if (peek().type === 'word' && peek().value === 'SELECT') {
			throw new TeachError('The visualiser shows one query at a time', 'unsupported', peek().start);
		}
		fail(`Unexpected “${peek().raw}”`);
	}

	return { distinct, items, from: { table, alias }, where, orderBy, limit, offset, spans };
}
