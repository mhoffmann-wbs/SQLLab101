// Recursive-descent parser for the teaching subset. Precedence follows PostgreSQL:
// OR < AND < NOT < comparison/IS/BETWEEN/IN/LIKE < || < + - < * / % < unary minus < ::.
import type {
	AggName,
	BinaryOp,
	CastType,
	AlterAction,
	AlterTableStmt,
	ColumnSpec,
	CreateTableStmt,
	Cte,
	DeleteStmt,
	DropTableStmt,
	Expr,
	FrameBound,
	InsertStmt,
	Join,
	JoinType,
	OrderItem,
	Query,
	ReferenceSpec,
	SelectItem,
	SelectStmt,
	SetItem,
	SetOpLink,
	SetOpName,
	Span,
	Statement,
	TableRef,
	UpdateStmt,
	WindowSpec,
	OnConflict,
	Returning,
	TableConstraint
} from './ast.ts';
import { constraintKey } from './ast.ts';
import { TeachError, tokenize, type Token } from './lexer.ts';

/** Clauses that are valid SQL but come in later chapters. */
const LATER: Record<string, string> = {
	RECURSIVE: 'recursive queries',
	LATERAL: 'LATERAL',
	TRUNCATE: 'TRUNCATE',
	VIEW: 'views',
	INDEX: 'indexes',
	BEGIN: 'transactions',
	COMMIT: 'transactions',
	ROLLBACK: 'transactions'
};

const RESERVED = new Set([
	'SELECT',
	'FROM',
	'WHERE',
	'GROUP',
	'HAVING',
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
	'JOIN',
	'INNER',
	'LEFT',
	'RIGHT',
	'FULL',
	'OUTER',
	'CROSS',
	'NATURAL',
	'ON',
	'USING',
	'CASE',
	'WHEN',
	'THEN',
	'ELSE',
	'END',
	'CAST',
	'UNION',
	'INTERSECT',
	'EXCEPT',
	'WITH',
	'EXISTS',
	'ANY',
	'SOME',
	'OVER',
	'PARTITION',
	'INSERT',
	'INTO',
	'VALUES',
	'UPDATE',
	'SET',
	'DELETE',
	'RETURNING',
	'CREATE',
	'TABLE',
	'DROP',
	'ALTER',
	'PRIMARY',
	'REFERENCES',
	'FOREIGN',
	'CHECK',
	'DEFAULT',
	'UNIQUE',
	'CONSTRAINT',
	...Object.keys(LATER)
]);

/** Reserved words that are also function names: LEFT('abc', 2). */
const RESERVED_FUNCTIONS = new Set(['LEFT', 'RIGHT']);

const AGGREGATES = new Set<string>(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);

const TYPES: Record<string, CastType['base']> = {
	INTEGER: 'int',
	INT: 'int',
	BIGINT: 'int',
	SMALLINT: 'int',
	SIGNED: 'int',
	UNSIGNED: 'int',
	TEXT: 'text',
	VARCHAR: 'text',
	CHAR: 'text',
	NUMERIC: 'decimal',
	DECIMAL: 'decimal',
	REAL: 'real',
	FLOAT: 'real',
	DOUBLE: 'real',
	DATE: 'date'
};

/** Parses one query (the SELECT chapters). */
export function parse(sql: string): Query {
	const s = parseStatement(sql);
	if ('kind' in s) {
		throw new TeachError('Expected a query (SELECT) here', 'syntax', 0);
	}
	return s;
}

/** Parses one query, INSERT, UPDATE or DELETE. */
export function parseStatement(sql: string): Statement {
	const tokens = tokenize(sql);
	let pos = 0;

	const peek = (offset = 0): Token => tokens[Math.min(pos + offset, tokens.length - 1)];
	const next = (): Token => tokens[pos++];
	const isWord = (w: string, offset = 0) =>
		peek(offset).type === 'word' && peek(offset).value === w;
	const isOp = (o: string, offset = 0) => peek(offset).type === 'op' && peek(offset).value === o;
	const lastEnd = () => tokens[pos - 1].end;

	function fail(message: string, t = peek()): never {
		throw new TeachError(message, 'syntax', t.start);
	}
	function unsupported(message: string, t = peek()): never {
		throw new TeachError(message, 'unsupported', t.start);
	}
	function later(t: Token): never {
		unsupported(`The visualiser can't show ${LATER[t.value]} yet`, t);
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
	function wholeNumber(what: string): number {
		if (peek().type !== 'number' || peek().value.includes('.'))
			fail(`${what} needs a whole number`);
		return Number(next().value);
	}

	/** At "(" followed by SELECT or WITH. */
	function startsQuery(): boolean {
		return isOp('(') && (isWord('SELECT', 1) || isWord('WITH', 1));
	}
	/** ( query ), returning the query and the span including the parentheses. */
	function subquery(): { query: Query; span: Span } {
		const start = expectOp('(').start;
		const q = query();
		expectOp(')');
		return { query: q, span: { start, end: lastEnd() } };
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
			if (isWord('ANY') || isWord('ALL') || isWord('SOME')) {
				unsupported(`The visualiser can't show ${peek().value} (…) yet; use IN, MIN or MAX`);
			}
			return { kind: 'binary', op, left, right: concat() };
		}
		if (isWord('IS')) {
			next();
			const negated = isWord('NOT') ? (next(), true) : false;
			if (isWord('DISTINCT')) unsupported("The visualiser can't show IS DISTINCT FROM yet");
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
			if (startsQuery()) {
				const { query: q, span } = subquery();
				return { kind: 'inQuery', expr: left, query: q, not: negated, span };
			}
			expectOp('(');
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
		return postfix();
	}
	function postfix(): Expr {
		const start = peek().start;
		let e = primary();
		if (isWord('OVER')) {
			if (e.kind !== 'call' && e.kind !== 'agg') fail('OVER goes after a function, such as RANK()');
			next();
			if (!isOp('(')) unsupported("The visualiser can't show named windows; write OVER (…)");
			next();
			const over = windowSpec();
			expectOp(')');
			e = { kind: 'window', fn: e, over, span: { start, end: lastEnd() } };
		}
		while (isOp('::')) {
			next();
			e = { kind: 'cast', expr: e, type: castType(), colon: true };
		}
		return e;
	}
	function windowSpec(): WindowSpec {
		const partitionBy: Expr[] = [];
		if (isWord('PARTITION')) {
			next();
			expectWord('BY');
			do {
				if (partitionBy.length) next();
				partitionBy.push(expr());
			} while (isOp(','));
		}
		const orderItems = isWord('ORDER') ? orderBy().items : [];
		let frame: WindowSpec['frame'];
		if (isWord('ROWS') || isWord('RANGE')) {
			const unit = next().value as 'ROWS' | 'RANGE';
			const bound = (): FrameBound => {
				if (isWord('UNBOUNDED')) {
					next();
					if (isWord('PRECEDING')) return (next(), { kind: 'unboundedPreceding' });
					if (isWord('FOLLOWING')) return (next(), { kind: 'unboundedFollowing' });
					fail('Expected PRECEDING or FOLLOWING');
				}
				if (isWord('CURRENT')) {
					next();
					expectWord('ROW');
					return { kind: 'currentRow' };
				}
				const n = wholeNumber('A frame bound');
				if (unit === 'RANGE') {
					unsupported("The visualiser can't show RANGE with an offset; use ROWS");
				}
				if (isWord('PRECEDING')) return (next(), { kind: 'preceding', n });
				if (isWord('FOLLOWING')) return (next(), { kind: 'following', n });
				return fail('Expected PRECEDING or FOLLOWING');
			};
			if (isWord('BETWEEN')) {
				next();
				const start = bound();
				expectWord('AND');
				frame = { unit, start, end: bound() };
			} else {
				frame = { unit, start: bound(), end: { kind: 'currentRow' } };
			}
		} else if (isWord('GROUPS')) {
			unsupported("The visualiser can't show GROUPS frames; use ROWS");
		}
		return { partitionBy, orderBy: orderItems, frame };
	}
	function castType(): CastType {
		const t = peek();
		if (t.type !== 'word') fail('Expected a data type here');
		const base = TYPES[t.value];
		if (!base) unsupported(`The visualiser doesn't know the type ${t.raw}`);
		next();
		let typeName = t.value;
		if (typeName === 'DOUBLE' && isWord('PRECISION')) {
			next();
			typeName = 'DOUBLE PRECISION';
		}
		if ((typeName === 'SIGNED' || typeName === 'UNSIGNED') && isWord('INTEGER')) next();
		let scale: number | undefined;
		if (isOp('(')) {
			next();
			wholeNumber('A type size');
			if (base === 'decimal') scale = 0;
			if (isOp(',')) {
				next();
				scale = wholeNumber('A type scale');
			}
			expectOp(')');
		}
		return { base, name: typeName, scale };
	}
	function argList(): Expr[] {
		const args: Expr[] = [];
		if (!isOp(')')) {
			args.push(expr());
			while (isOp(',')) {
				next();
				args.push(expr());
			}
		}
		expectOp(')');
		return args;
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
		if (startsQuery()) return { kind: 'subquery', ...subquery() };
		if (isOp('(')) {
			next();
			const inner = expr();
			expectOp(')');
			return inner;
		}
		if (t.type === 'word') {
			const call = isOp('(', 1);
			switch (t.value) {
				case 'NULL':
					return (next(), { kind: 'literal', value: null });
				case 'TRUE':
					return (next(), { kind: 'literal', value: true });
				case 'FALSE':
					return (next(), { kind: 'literal', value: false });
				case 'CASE':
					return caseExpr();
				case 'EXISTS': {
					next();
					if (!startsQuery()) fail('EXISTS needs a subquery in parentheses: EXISTS (SELECT …)');
					const { query: q, span } = subquery();
					return { kind: 'exists', query: q, span: { start: t.start, end: span.end } };
				}
				case 'CAST': {
					next();
					expectOp('(');
					const inner = expr();
					expectWord('AS');
					const type = castType();
					expectOp(')');
					return { kind: 'cast', expr: inner, type, colon: false };
				}
				case 'CURRENT_DATE':
					if (!call) return (next(), { kind: 'currentDate' });
					break;
				case 'DATE':
					if (peek(1).type === 'string') {
						next();
						return { kind: 'dateLiteral', value: next().value };
					}
					break;
				case 'INTERVAL': {
					next();
					if (peek().type === 'string') {
						unsupported("The visualiser can't show PostgreSQL intervals yet; add a number of days");
					}
					const value = additive();
					const unit = peek().value.replace(/S$/, '');
					if (unit !== 'DAY' && unit !== 'MONTH' && unit !== 'YEAR') {
						fail('Expected DAY, MONTH or YEAR here');
					}
					next();
					return { kind: 'interval', value, unit };
				}
				case 'EXTRACT':
					if (call) {
						next();
						next();
						const field = peek().value;
						if (field !== 'YEAR' && field !== 'MONTH' && field !== 'DAY') {
							unsupported('The visualiser can EXTRACT only YEAR, MONTH and DAY');
						}
						next();
						expectWord('FROM');
						const inner = expr();
						expectOp(')');
						return { kind: 'extract', field, expr: inner };
					}
					break;
			}
			if (LATER[t.value]) later(t);
			if (call && (!RESERVED.has(t.value) || RESERVED_FUNCTIONS.has(t.value))) {
				next();
				next();
				if (AGGREGATES.has(t.value)) return aggregate(t);
				return { kind: 'call', name: t.value, args: argList() };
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
	function aggregate(t: Token): Expr {
		const aggName = t.value as AggName;
		if (isOp('*')) {
			if (aggName !== 'COUNT') fail(`${aggName}(*) is not allowed; only COUNT(*) is`);
			next();
			expectOp(')');
			return {
				kind: 'agg',
				name: aggName,
				distinct: false,
				span: { start: t.start, end: lastEnd() }
			};
		}
		const distinct = isWord('DISTINCT') ? (next(), true) : false;
		if (!distinct && isWord('ALL')) next();
		const arg = expr();
		if (isOp(',')) fail(`${aggName}() takes one value`);
		expectOp(')');
		return { kind: 'agg', name: aggName, arg, distinct, span: { start: t.start, end: lastEnd() } };
	}
	function caseExpr(): Expr {
		next(); // CASE
		const operand = isWord('WHEN') ? undefined : expr();
		const whens: { when: Expr; then: Expr }[] = [];
		while (isWord('WHEN')) {
			next();
			const when = expr();
			expectWord('THEN');
			whens.push({ when, then: expr() });
		}
		if (whens.length === 0) fail('CASE needs at least one WHEN … THEN');
		let elseExpr: Expr | undefined;
		if (isWord('ELSE')) {
			next();
			elseExpr = expr();
		}
		expectWord('END');
		return { kind: 'case', operand, whens, else: elseExpr };
	}

	// --- statement ---
	function alias(): string | undefined {
		if (isWord('AS')) {
			next();
			return name();
		}
		if (peek().type === 'quoted' || (peek().type === 'word' && !RESERVED.has(peek().value))) {
			return name();
		}
		return undefined;
	}

	/** The items of a SELECT list (and of RETURNING): expressions with aliases, *, table.*. */
	function selectList(): SelectItem[] {
		const items: SelectItem[] = [];
		do {
			if (items.length) next(); // the comma
			const start = peek().start;
			if (isOp('*')) {
				next();
				items.push({ kind: 'star', span: { start, end: lastEnd() } });
				continue;
			}
			if ((peek().type === 'word' || peek().type === 'quoted') && isOp('.', 1) && isOp('*', 2)) {
				const table = name();
				next();
				next();
				items.push({ kind: 'star', table, span: { start, end: lastEnd() } });
				continue;
			}
			const e = expr();
			items.push({ kind: 'expr', expr: e, alias: alias(), span: { start, end: lastEnd() } });
		} while (isOp(','));
		return items;
	}

	function tableRef(): TableRef {
		if (startsQuery()) {
			const { query: q, span } = subquery();
			const a = alias();
			return { table: a ?? '', alias: a, subquery: q, subquerySpan: span };
		}
		if (peek().type === 'word' && LATER[peek().value]) later(peek());
		const table = name();
		return { table, alias: alias() };
	}

	function orderBy(): { items: OrderItem[]; span: Span } {
		const start = next().start;
		expectWord('BY');
		const items: OrderItem[] = [];
		do {
			if (items.length) next();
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
			items.push({ expr: e, desc, nulls });
		} while (isOp(','));
		return { items, span: { start, end: lastEnd() } };
	}

	function limit(): { limit: number; offset?: number; span: Span } {
		const start = next().start;
		const n = wholeNumber('LIMIT');
		if (isOp(',')) {
			unsupported('LIMIT offset, count is MySQL/SQLite shorthand; write LIMIT count OFFSET offset');
		}
		let offset: number | undefined;
		if (isWord('OFFSET')) {
			next();
			offset = wholeNumber('OFFSET');
		}
		return { limit: n, offset, span: { start, end: lastEnd() } };
	}

	/** The JOINs (and comma-separated tables) after a FROM item. */
	function joinList(): Join[] {
		const joins: Join[] = [];
		for (;;) {
			const start = peek().start;
			if (isOp(',')) {
				next();
				joins.push({
					...tableRef(),
					type: 'cross',
					comma: true,
					span: { start, end: lastEnd() }
				});
				continue;
			}
			if (isWord('NATURAL')) {
				unsupported("The visualiser can't show NATURAL JOIN; write JOIN … ON");
			}
			let type: JoinType | undefined;
			if (isWord('JOIN')) type = 'inner';
			else if (isWord('INNER')) type = 'inner';
			else if (isWord('LEFT')) type = 'left';
			else if (isWord('RIGHT')) type = 'right';
			else if (isWord('FULL')) type = 'full';
			else if (isWord('CROSS')) type = 'cross';
			if (!type) break;
			if (!isWord('JOIN')) {
				next();
				if (isWord('OUTER')) {
					if (type === 'inner' || type === 'cross') fail('OUTER goes with LEFT, RIGHT or FULL');
					next();
				}
			}
			expectWord('JOIN');
			const ref = tableRef();
			let on: Expr | undefined;
			if (type !== 'cross') {
				if (isWord('USING')) {
					unsupported("The visualiser can't show USING yet; write ON a.x = b.x");
				}
				expectWord('ON');
				on = expr();
			}
			joins.push({ ...ref, type, on, span: { start, end: lastEnd() } });
		}
		return joins;
	}

	/** SELECT … FROM … WHERE … GROUP BY … HAVING …, without ORDER BY / LIMIT. */
	function selectCore(): SelectStmt {
		const spans: SelectStmt['spans'] = {};
		if (peek().type === 'word' && LATER[peek().value]) later(peek());
		const selectTok = expectWord('SELECT');
		let distinct = false;
		if (isWord('DISTINCT')) {
			next();
			distinct = true;
		} else if (isWord('ALL')) next();

		const items = selectList();
		spans.select = { start: selectTok.start, end: lastEnd() };

		let from: TableRef | undefined;
		const joins: Join[] = [];
		if (isWord('FROM')) {
			const fromTok = next();
			from = tableRef();
			spans.from = { start: fromTok.start, end: lastEnd() };
			joins.push(...joinList());
		} else if (!isQueryEnd() && !isWord('WHERE')) {
			fail(`Expected FROM or a comma here, found “${peek().raw}”`);
		}

		let where: Expr | undefined;
		if (isWord('WHERE')) {
			const start = next().start;
			where = expr();
			spans.where = { start, end: lastEnd() };
		}

		const groupBy: Expr[] = [];
		const groupSpans: Span[] = [];
		if (isWord('GROUP')) {
			const start = next().start;
			expectWord('BY');
			do {
				if (groupBy.length) next();
				const itemStart = peek().start;
				groupBy.push(expr());
				groupSpans.push({ start: itemStart, end: lastEnd() });
			} while (isOp(','));
			spans.groupBy = { start, end: lastEnd() };
		}

		let having: Expr | undefined;
		if (isWord('HAVING')) {
			const start = next().start;
			having = expr();
			spans.having = { start, end: lastEnd() };
		}

		return {
			distinct,
			items,
			from,
			joins,
			where,
			groupBy,
			groupSpans,
			having,
			orderBy: [],
			spans
		};
	}

	/** Where a SELECT without FROM may end. */
	function isQueryEnd(): boolean {
		const t = peek();
		return (
			t.type === 'eof' ||
			isOp(';') ||
			isOp(')') ||
			['UNION', 'INTERSECT', 'EXCEPT', 'ORDER', 'LIMIT', 'GROUP', 'HAVING'].includes(
				t.type === 'word' ? t.value : ''
			)
		);
	}

	/** [WITH …] SELECT … [UNION|INTERSECT|EXCEPT [ALL] SELECT …]… [ORDER BY …] [LIMIT …] */
	function query(): Query {
		const ctes: Cte[] = [];
		const spans: Query['spans'] = {};
		if (isWord('WITH')) {
			const start = next().start;
			if (isWord('RECURSIVE')) later(peek());
			do {
				if (ctes.length) next();
				const cteStart = peek().start;
				const cteName = name();
				const columns: string[] = [];
				if (isOp('(')) {
					next();
					columns.push(name());
					while (isOp(',')) {
						next();
						columns.push(name());
					}
					expectOp(')');
				}
				expectWord('AS');
				if (!startsQuery()) fail('Expected ( SELECT … ) after AS');
				const { query: q } = subquery();
				ctes.push({ name: cteName, columns, query: q, span: { start: cteStart, end: lastEnd() } });
			} while (isOp(','));
			spans.with = { start, end: lastEnd() };
		}
		if (isOp('(') && isWord('SELECT', 1)) {
			unsupported("The visualiser can't show a SELECT in parentheses here; remove the parentheses");
		}
		const selects = [selectCore()];
		const ops: SetOpLink[] = [];
		while (isWord('UNION') || isWord('INTERSECT') || isWord('EXCEPT')) {
			const t = next();
			let all = false;
			if (isWord('ALL')) {
				next();
				all = true;
			} else if (isWord('DISTINCT')) next();
			ops.push({ op: t.value as SetOpName, all, span: { start: t.start, end: lastEnd() } });
			if (isOp('(')) {
				unsupported(
					"The visualiser can't show a SELECT in parentheses here; remove the parentheses"
				);
			}
			selects.push(selectCore());
		}
		const q: Query = { with: ctes, selects, ops, orderBy: [], spans };
		const single = selects.length === 1 ? selects[0] : undefined;
		if (isWord('ORDER')) {
			const o = orderBy();
			if (single) {
				single.orderBy = o.items;
				single.spans.orderBy = o.span;
			} else {
				q.orderBy = o.items;
				q.spans.orderBy = o.span;
			}
		}
		if (isWord('LIMIT')) {
			const l = limit();
			const target = single ?? q;
			target.limit = l.limit;
			target.offset = l.offset;
			if (single) single.spans.limit = l.span;
			else q.spans.limit = l.span;
		}
		return q;
	}

	// --- INSERT / UPDATE / DELETE ---
	/** Clauses of the dialects' DML extensions that the visualiser doesn't show. */
	function dmlExtras() {
		if (isWord('ORDER') || isWord('LIMIT')) {
			unsupported("The visualiser can't show ORDER BY / LIMIT in UPDATE or DELETE");
		}
	}

	/** [RETURNING items] at the end of INSERT / UPDATE / DELETE. */
	function returning(): Returning | undefined {
		if (!isWord('RETURNING')) return undefined;
		const start = next().start;
		const items = selectList();
		return { items, span: { start, end: lastEnd() } };
	}

	/** column = expr, … after SET (UPDATE, DO UPDATE SET, ON DUPLICATE KEY UPDATE). */
	function setList(): SetItem[] {
		const sets: SetItem[] = [];
		do {
			if (sets.length) next();
			const itemStart = peek().start;
			let column = name();
			let table: string | undefined;
			if (isOp('.')) {
				next();
				table = column;
				column = name();
			}
			expectOp('=');
			if (isWord('DEFAULT')) unsupported("The visualiser can't show SET … = DEFAULT yet");
			sets.push({ column, table, expr: expr(), span: { start: itemStart, end: lastEnd() } });
		} while (isOp(','));
		return sets;
	}

	/** ON CONFLICT [(columns)] DO NOTHING | DO UPDATE SET … [WHERE …], or ON DUPLICATE KEY UPDATE …. */
	function onConflict(): OnConflict {
		const start = expectWord('ON').start;
		if (isWord('DUPLICATE')) {
			next();
			expectWord('KEY');
			expectWord('UPDATE');
			const sets = setList();
			return {
				style: 'duplicateKey',
				target: [],
				action: 'update',
				sets,
				span: { start, end: lastEnd() }
			};
		}
		expectWord('CONFLICT');
		let target: string[] = [];
		if (isWord('ON') && isWord('CONSTRAINT', 1)) {
			unsupported(
				"The visualiser can't show ON CONFLICT ON CONSTRAINT yet; name the columns instead"
			);
		}
		if (isOp('(')) target = nameList();
		if (isWord('WHERE')) unsupported("The visualiser can't show ON CONFLICT (…) WHERE yet");
		expectWord('DO');
		if (isWord('NOTHING')) {
			next();
			return {
				style: 'conflict',
				target,
				action: 'nothing',
				sets: [],
				span: { start, end: lastEnd() }
			};
		}
		expectWord('UPDATE');
		expectWord('SET');
		const sets = setList();
		const w = where();
		return {
			style: 'conflict',
			target,
			action: 'update',
			sets,
			where: w.where,
			span: { start, end: lastEnd() }
		};
	}

	function where(): { where?: Expr; span?: Span } {
		if (!isWord('WHERE')) return {};
		const start = next().start;
		const e = expr();
		return { where: e, span: { start, end: lastEnd() } };
	}

	function insert(): InsertStmt {
		const start = next().start;
		if (isWord('OR')) unsupported("The visualiser can't show INSERT OR … yet");
		let ignore: OnConflict | undefined;
		if (isWord('IGNORE')) {
			const t = next();
			ignore = {
				style: 'ignore',
				target: [],
				action: 'nothing',
				sets: [],
				span: { start: t.start, end: lastEnd() }
			};
		}
		expectWord('INTO');
		const table = name();
		let insertAlias: string | undefined;
		if (isWord('AS')) {
			next();
			insertAlias = name();
		}
		const columns: string[] = [];
		if (isOp('(')) {
			next();
			do {
				if (columns.length) next();
				columns.push(name());
			} while (isOp(','));
			expectOp(')');
		}
		const stmt: InsertStmt = {
			kind: 'insert',
			table,
			alias: insertAlias,
			columns,
			spans: { insert: { start, end: lastEnd() } }
		};
		if (isWord('VALUES')) {
			const vStart = next().start;
			const rows: Expr[][] = [];
			do {
				if (rows.length) next();
				expectOp('(');
				const row: Expr[] = [];
				do {
					if (row.length) next();
					if (isWord('DEFAULT')) {
						next();
						row.push({ kind: 'default' });
					} else row.push(expr());
				} while (isOp(','));
				expectOp(')');
				rows.push(row);
			} while (isOp(','));
			stmt.values = rows;
			stmt.spans.values = { start: vStart, end: lastEnd() };
		} else if (isWord('SELECT') || isWord('WITH')) {
			const qStart = peek().start;
			stmt.query = query();
			stmt.spans.query = { start: qStart, end: lastEnd() };
		} else if (isWord('DEFAULT') && !columns.length) {
			const dStart = next().start;
			expectWord('VALUES');
			stmt.defaultValues = true;
			stmt.spans.values = { start: dStart, end: lastEnd() };
		} else {
			fail(
				columns.length
					? 'Expected VALUES or SELECT here'
					: 'Expected (columns), VALUES or SELECT here'
			);
		}
		if (isWord('AS') && stmt.values) {
			const aStart = next().start;
			stmt.rowAlias = name();
			if (isOp('(')) unsupported("The visualiser can't show column names after AS here yet");
			stmt.spans.rowAlias = { start: aStart, end: lastEnd() };
		}
		stmt.conflict = ignore;
		if (isWord('ON')) {
			if (ignore)
				unsupported("The visualiser can't show INSERT IGNORE together with ON DUPLICATE KEY");
			stmt.conflict = onConflict();
			if (isWord('ON')) unsupported("The visualiser can't show several ON CONFLICT clauses");
		}
		stmt.returning = returning();
		return stmt;
	}

	function update(): UpdateStmt {
		const start = next().start;
		if (isWord('OR')) unsupported("The visualiser can't show UPDATE OR … yet");
		const bareAlias = peek(1).type !== 'eof' && !isWord('AS', 1) && !isWord('SET', 1);
		const table = tableRef();
		if (table.subquery) fail('Expected a table name after UPDATE');
		const updateSpan = { start, end: lastEnd() };
		// MySQL: UPDATE a JOIN b ON … SET … / UPDATE a, b SET …
		const joins = joinList();
		let joinStyle: UpdateStmt['joinStyle'] = joins.length ? 'join' : undefined;
		const setStart = expectWord('SET').start;
		const sets = setList();
		const setSpan = { start: setStart, end: lastEnd() };
		// PostgreSQL / SQLite: UPDATE a SET … FROM b [JOIN …]
		if (isWord('FROM')) {
			if (joinStyle) fail('Expected WHERE here');
			const fromStart = next().start;
			const first = tableRef();
			joins.push({
				...first,
				type: 'cross',
				comma: true,
				span: { start: fromStart, end: lastEnd() }
			});
			joins.push(...joinList());
			joinStyle = 'from';
		}
		const w = where();
		dmlExtras();
		return {
			kind: 'update',
			table,
			joins,
			joinStyle,
			bareAlias: bareAlias && table.alias !== undefined,
			sets,
			where: w.where,
			returning: returning(),
			spans: { update: updateSpan, set: setSpan, where: w.span }
		};
	}

	function del(): DeleteStmt {
		const start = next().start;
		expectWord('FROM');
		const bareAlias = !isWord('AS', 1);
		const table = tableRef();
		if (table.subquery) fail('Expected a table name after DELETE FROM');
		const deleteSpan = { start, end: lastEnd() };
		if (isWord('USING')) unsupported("The visualiser can't show DELETE … USING yet");
		const w = where();
		dmlExtras();
		return {
			kind: 'delete',
			table,
			bareAlias: bareAlias && table.alias !== undefined,
			where: w.where,
			returning: returning(),
			spans: { delete: deleteSpan, where: w.span }
		};
	}

	// --- CREATE / ALTER / DROP TABLE ---
	/** [CONSTRAINT name]: kept for table constraints, ignored on a column. */
	function constraintName(): string | undefined {
		if (!isWord('CONSTRAINT')) return undefined;
		next();
		return name();
	}
	/** PRIMARY KEY (…) | UNIQUE (…) | CHECK (…) | FOREIGN KEY (…) REFERENCES …; undefined if none follows. */
	function tableConstraint(): TableConstraint | undefined {
		if (isWord('PRIMARY')) {
			next();
			expectWord('KEY');
			return { kind: 'primaryKey', columns: nameList() };
		}
		if (isWord('UNIQUE')) {
			next();
			return { kind: 'unique', columns: nameList() };
		}
		if (isWord('CHECK')) return { kind: 'check', ...check() };
		if (isWord('FOREIGN')) {
			next();
			expectWord('KEY');
			const columns = nameList();
			if (columns.length > 1)
				unsupported("The visualiser can't show foreign keys over several columns");
			if (!isWord('REFERENCES')) fail('Expected REFERENCES here');
			return { kind: 'foreignKey', columns, ref: references() };
		}
		return undefined;
	}
	function nameList(): string[] {
		expectOp('(');
		const list = [name()];
		while (isOp(',')) {
			next();
			list.push(name());
		}
		expectOp(')');
		return list;
	}
	function check(): { expr: Expr; text: string } {
		next();
		expectOp('(');
		const start = peek().start;
		const e = expr();
		const text = sql.slice(start, lastEnd()).trim();
		expectOp(')');
		return { expr: e, text };
	}
	function references(): ReferenceSpec {
		next();
		const ref: ReferenceSpec = { table: name() };
		if (isOp('(')) {
			const cols = nameList();
			if (cols.length > 1)
				unsupported("The visualiser can't show foreign keys over several columns");
			ref.column = cols[0];
		}
		while (isWord('ON')) {
			next();
			if (isWord('UPDATE')) unsupported("The visualiser can't show ON UPDATE yet");
			expectWord('DELETE');
			if (isWord('CASCADE')) {
				next();
				ref.onDelete = 'cascade';
			} else if (isWord('SET')) {
				next();
				if (isWord('DEFAULT')) unsupported("The visualiser can't show ON DELETE SET DEFAULT");
				expectWord('NULL');
				ref.onDelete = 'set null';
			} else if (isWord('RESTRICT')) next();
			else if (isWord('NO')) {
				next();
				expectWord('ACTION');
			} else fail('Expected CASCADE, SET NULL, RESTRICT or NO ACTION here');
		}
		return ref;
	}
	/** A column type: VARCHAR(40), NUMERIC(6, 2), DOUBLE PRECISION, … */
	function typeSpec(colName: string): Pick<ColumnSpec, 'declared' | 'typeName' | 'args'> {
		const typeTok = peek();
		if (typeTok.type !== 'word') fail(`Expected a type for the column ${colName}`);
		let typeName = next().value;
		if (typeName === 'DOUBLE' && isWord('PRECISION')) next();
		if (typeName === 'CHARACTER' && isWord('VARYING')) {
			next();
			typeName = 'VARCHAR';
		}
		const args: number[] = [];
		if (isOp('(')) {
			next();
			args.push(wholeNumber(typeName));
			while (isOp(',')) {
				next();
				args.push(wholeNumber(typeName));
			}
			expectOp(')');
		}
		return { declared: sql.slice(typeTok.start, lastEnd()).toUpperCase(), typeName, args };
	}
	function columnSpec(): ColumnSpec {
		const start = peek().start;
		const colName = name();
		const col: ColumnSpec = {
			name: colName,
			...typeSpec(colName),
			notNull: false,
			primaryKey: false,
			unique: false,
			span: { start, end: start }
		};
		for (;;) {
			constraintName();
			if (isWord('NOT')) {
				next();
				expectWord('NULL');
				col.notNull = true;
			} else if (isWord('NULL')) next();
			else if (isWord('PRIMARY')) {
				next();
				expectWord('KEY');
				col.primaryKey = true;
				if (isWord('AUTOINCREMENT')) {
					next();
					col.auto = 'autoincrement';
				}
			} else if (isWord('UNIQUE')) {
				next();
				col.unique = true;
			} else if (isWord('DEFAULT')) {
				next();
				col.default = unary();
			} else if (isWord('CHECK')) col.check = check();
			else if (isWord('REFERENCES')) col.references = references();
			else if (isWord('AUTO_INCREMENT')) {
				next();
				col.auto = 'autoIncrement';
			} else if (isWord('AUTOINCREMENT')) {
				next();
				col.auto = 'autoincrement';
			} else if (isWord('GENERATED')) {
				next();
				let always = false;
				if (isWord('ALWAYS')) {
					next();
					always = true;
				} else {
					expectWord('BY');
					expectWord('DEFAULT');
				}
				expectWord('AS');
				expectWord('IDENTITY');
				col.auto = always ? 'identityAlways' : 'identity';
			} else break;
		}
		col.span.end = lastEnd();
		return col;
	}
	function createTable(): CreateTableStmt {
		const start = next().start;
		if (
			isWord('TEMP') ||
			isWord('TEMPORARY') ||
			isWord('VIEW') ||
			isWord('INDEX') ||
			isWord('UNIQUE')
		)
			unsupported(`The visualiser can't show CREATE ${peek().value} yet`);
		expectWord('TABLE');
		let ifNotExists = false;
		if (isWord('IF')) {
			next();
			expectWord('NOT');
			expectWord('EXISTS');
			ifNotExists = true;
		}
		const table = name();
		const createSpan = { start, end: lastEnd() };
		const stmt: CreateTableStmt = {
			kind: 'create',
			table,
			ifNotExists,
			columns: [],
			uniques: [],
			foreignKeys: [],
			checks: [],
			spans: { create: createSpan, body: createSpan }
		};
		if (isWord('AS')) {
			const asStart = next().start;
			if (startsQuery())
				unsupported(
					"The visualiser can't show CREATE TABLE … AS (…) yet; leave out the parentheses"
				);
			if (!isWord('SELECT') && !isWord('WITH')) fail('Expected SELECT here');
			stmt.query = query();
			stmt.spans.body = { start: asStart, end: lastEnd() };
			return stmt;
		}
		const bodyStart = expectOp('(').start;
		let items = 0;
		do {
			if (items++) next();
			const cName = constraintName();
			const c = tableConstraint();
			if (!c) {
				stmt.columns.push(columnSpec());
				continue;
			}
			if (cName) (stmt.names ??= {})[constraintKey(c)] = cName;
			if (c.kind === 'primaryKey') {
				if (stmt.primaryKey) fail('Only one PRIMARY KEY per table');
				stmt.primaryKey = c.columns;
			} else if (c.kind === 'unique') stmt.uniques.push(c.columns);
			else if (c.kind === 'check') stmt.checks.push({ expr: c.expr, text: c.text });
			else stmt.foreignKeys.push({ columns: c.columns, ...c.ref });
		} while (isOp(','));
		expectOp(')');
		stmt.spans.body = { start: bodyStart, end: lastEnd() };
		if (peek().type === 'word' && !isOp(';')) {
			if (isWord('STRICT') || isWord('WITHOUT') || isWord('ENGINE'))
				unsupported(`The visualiser can't show table options (${peek().value}) yet`);
		}
		return stmt;
	}
	function dropTable(): DropTableStmt {
		const start = next().start;
		if (!isWord('TABLE')) unsupported(`The visualiser can't show DROP ${peek().value} yet`);
		next();
		let ifExists = false;
		if (isWord('IF')) {
			next();
			expectWord('EXISTS');
			ifExists = true;
		}
		const table = name();
		if (isOp(',')) unsupported('The visualiser drops one table at a time');
		if (isWord('CASCADE')) unsupported("The visualiser can't show DROP TABLE … CASCADE yet");
		return { kind: 'drop', table, ifExists, spans: { drop: { start, end: lastEnd() } } };
	}
	function alterTable(): AlterTableStmt {
		const start = next().start;
		expectWord('TABLE');
		const table = name();
		const alter = { start, end: lastEnd() };
		const aStart = peek().start;
		let action: AlterAction;
		if (isWord('ADD')) {
			next();
			const cName = constraintName();
			const c = tableConstraint();
			if (c) action = { kind: 'addConstraint', constraint: c, name: cName };
			else if (cName) return fail('Expected PRIMARY KEY, UNIQUE, CHECK or FOREIGN KEY here');
			else {
				if (isWord('COLUMN')) next();
				action = { kind: 'addColumn', column: columnSpec() };
			}
		} else if (isWord('DROP')) {
			next();
			if (isWord('CONSTRAINT')) unsupported("The visualiser can't show DROP CONSTRAINT yet");
			if (isWord('COLUMN')) next();
			action = { kind: 'dropColumn', column: name() };
		} else if (isWord('RENAME')) {
			next();
			if (isWord('TO')) {
				next();
				action = { kind: 'renameTable', to: name() };
			} else {
				if (isWord('COLUMN')) next();
				const from = name();
				expectWord('TO');
				action = { kind: 'renameColumn', from, to: name() };
			}
		} else if (isWord('ALTER')) {
			next();
			if (isWord('COLUMN')) next();
			const column = name();
			const typeStart = peek().start;
			let setData = false;
			if (isWord('SET') && isWord('DATA', 1)) {
				next();
				next();
				setData = true;
			}
			if (!isWord('TYPE')) unsupported("The visualiser can't show ALTER COLUMN … SET / DROP yet");
			next();
			const spec: ColumnSpec = {
				name: column,
				...typeSpec(column),
				notNull: false,
				primaryKey: false,
				unique: false,
				span: { start: typeStart, end: lastEnd() }
			};
			let using: Expr | undefined;
			if (isWord('USING')) {
				next();
				using = expr();
			}
			action = {
				kind: 'alterType',
				column,
				spec,
				using,
				style: 'alter',
				setData,
				typeSpan: { start: typeStart, end: lastEnd() }
			};
		} else if (isWord('MODIFY')) {
			next();
			if (isWord('COLUMN')) next();
			const typeStart = peek().start;
			const spec = columnSpec();
			action = {
				kind: 'alterType',
				column: spec.name,
				spec,
				style: 'modify',
				setData: false,
				typeSpan: { start: typeStart, end: lastEnd() }
			};
		} else if (isWord('CHANGE')) {
			return unsupported(
				"The visualiser can't show CHANGE COLUMN yet; write MODIFY or RENAME COLUMN"
			);
		} else return fail('Expected ADD, DROP, RENAME or ALTER here');
		if (isOp(',')) unsupported('The visualiser shows one change per ALTER TABLE');
		return {
			kind: 'alter',
			table,
			action,
			spans: { alter, action: { start: aStart, end: lastEnd() } }
		};
	}

	const result: Statement = isWord('INSERT')
		? insert()
		: isWord('UPDATE')
			? update()
			: isWord('DELETE')
				? del()
				: isWord('CREATE')
					? createTable()
					: isWord('DROP')
						? dropTable()
						: isWord('ALTER')
							? alterTable()
							: query();
	if (isOp(';')) next();
	if (peek().type !== 'eof') {
		if (peek().type === 'word' && LATER[peek().value]) later(peek());
		if (
			['SELECT', 'WITH', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER'].some((w) =>
				isWord(w)
			)
		) {
			unsupported('The visualiser shows one statement at a time');
		}
		fail(`Unexpected “${peek().raw}”`);
	}
	return result;
}
