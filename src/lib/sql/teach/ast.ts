// AST of the teaching subset: one SELECT with joins, grouping, CASE, CAST and the common functions.
// Subqueries, set operations, window functions and DML come in later chapters.

export type AggName = 'COUNT' | 'SUM' | 'AVG' | 'MIN' | 'MAX';

/** A type in CAST(x AS type) or x::type. `name` is the type as written (upper case). */
export interface CastType {
	base: 'int' | 'text' | 'decimal' | 'real' | 'date';
	name: string;
	/** NUMERIC(p, s) / DECIMAL(p, s): digits after the point. */
	scale?: number;
}

export type Expr =
	| {
			kind: 'literal';
			value: string | number | boolean | null;
			/** A number written with a decimal point (7.0 is not a whole number to the engines). */
			decimal?: boolean;
	  }
	| { kind: 'column'; table?: string; name: string }
	| { kind: 'unary'; op: 'NOT' | '-'; expr: Expr }
	| { kind: 'binary'; op: BinaryOp; left: Expr; right: Expr }
	| { kind: 'isNull'; expr: Expr; not: boolean }
	| { kind: 'between'; expr: Expr; low: Expr; high: Expr; not: boolean }
	| { kind: 'in'; expr: Expr; list: Expr[]; not: boolean }
	| { kind: 'like'; expr: Expr; pattern: Expr; not: boolean; ilike: boolean }
	| { kind: 'call'; name: string; args: Expr[] }
	| { kind: 'case'; operand?: Expr; whens: { when: Expr; then: Expr }[]; else?: Expr }
	/** `colon`: written as x::type (PostgreSQL only). */
	| { kind: 'cast'; expr: Expr; type: CastType; colon: boolean }
	| { kind: 'extract'; field: 'YEAR' | 'MONTH' | 'DAY'; expr: Expr }
	/** DATE '2024-01-05' */
	| { kind: 'dateLiteral'; value: string }
	| { kind: 'currentDate' }
	/** MySQL's INTERVAL 7 DAY, only valid inside DATE_ADD / DATE_SUB. */
	| { kind: 'interval'; value: Expr; unit: 'DAY' | 'MONTH' | 'YEAR' }
	/** An aggregate; `arg` is missing for COUNT(*). `span` is its source text, for labels. */
	| { kind: 'agg'; name: AggName; arg?: Expr; distinct: boolean; span: Span };

export type BinaryOp =
	'AND' | 'OR' | '=' | '<>' | '<' | '<=' | '>' | '>=' | '+' | '-' | '*' | '/' | '%' | '||';

/** Source range [start, end) in the query text. */
export interface Span {
	start: number;
	end: number;
}

export type SelectItem =
	| { kind: 'star'; table?: string; span: Span }
	| { kind: 'expr'; expr: Expr; alias?: string; span: Span };

export interface OrderItem {
	expr: Expr;
	desc: boolean;
	nulls?: 'first' | 'last';
}

export interface TableRef {
	table: string;
	alias?: string;
}

export type JoinType = 'inner' | 'left' | 'right' | 'full' | 'cross';

export interface Join extends TableRef {
	type: JoinType;
	on?: Expr;
	/** `FROM a, b`: a cross join written with a comma. */
	comma?: boolean;
	span: Span;
}

export interface SelectStmt {
	distinct: boolean;
	items: SelectItem[];
	from: TableRef;
	joins: Join[];
	where?: Expr;
	groupBy: Expr[];
	/** Source text of each GROUP BY item, for labels. */
	groupSpans: Span[];
	having?: Expr;
	orderBy: OrderItem[];
	limit?: number;
	offset?: number;
	/** Where each clause sits in the source, for highlighting (joins carry their own span). */
	spans: Partial<
		Record<'select' | 'from' | 'where' | 'groupBy' | 'having' | 'orderBy' | 'limit', Span>
	>;
}

/** The direct sub-expressions of an expression. */
export function children(e: Expr): Expr[] {
	switch (e.kind) {
		case 'unary':
		case 'isNull':
		case 'cast':
		case 'extract':
			return [e.expr];
		case 'binary':
			return [e.left, e.right];
		case 'between':
			return [e.expr, e.low, e.high];
		case 'in':
			return [e.expr, ...e.list];
		case 'like':
			return [e.expr, e.pattern];
		case 'call':
			return e.args;
		case 'case':
			return [
				...(e.operand ? [e.operand] : []),
				...e.whens.flatMap((w) => [w.when, w.then]),
				...(e.else ? [e.else] : [])
			];
		case 'interval':
			return [e.value];
		case 'agg':
			return e.arg ? [e.arg] : [];
		default:
			return [];
	}
}

/** Every aggregate in an expression (not looking inside aggregates). */
export function aggregatesIn(e: Expr | undefined): Extract<Expr, { kind: 'agg' }>[] {
	if (!e) return [];
	if (e.kind === 'agg') return [e];
	return children(e).flatMap(aggregatesIn);
}

/** Structural equality, ignoring source positions. */
export function sameExpr(a: Expr, b: Expr): boolean {
	const strip = (k: string, v: unknown) => (k === 'span' ? undefined : v);
	return JSON.stringify(a, strip) === JSON.stringify(b, strip);
}
