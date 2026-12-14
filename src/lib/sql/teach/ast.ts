// AST of the teaching subset. Grows chapter by chapter (JOIN, GROUP BY, … come later).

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
	| { kind: 'call'; name: string; args: Expr[] };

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

export interface SelectStmt {
	distinct: boolean;
	items: SelectItem[];
	from: { table: string; alias?: string };
	where?: Expr;
	orderBy: OrderItem[];
	limit?: number;
	offset?: number;
	/** Where each clause sits in the source, for highlighting. */
	spans: Partial<Record<'select' | 'from' | 'where' | 'orderBy' | 'limit', Span>>;
}
