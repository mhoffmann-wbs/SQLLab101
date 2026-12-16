// AST of the teaching subset: a query is an optional WITH list plus one SELECT, or several combined
// with UNION / INTERSECT / EXCEPT. A SELECT has joins, grouping, CASE, CAST, the common functions and
// subqueries (scalar, IN, EXISTS, derived tables) and window functions. A statement is a query, one
// INSERT / UPDATE / DELETE, or one CREATE / ALTER / DROP TABLE.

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
	/** DEFAULT in INSERT … VALUES: the column's default (or its next number). Only valid there. */
	| { kind: 'default' }
	/** MySQL's INTERVAL 7 DAY, only valid inside DATE_ADD / DATE_SUB. */
	| { kind: 'interval'; value: Expr; unit: 'DAY' | 'MONTH' | 'YEAR' }
	/** An aggregate; `arg` is missing for COUNT(*). `span` is its source text, for labels. */
	| { kind: 'agg'; name: AggName; arg?: Expr; distinct: boolean; span: Span }
	/** A subquery used as one value: (SELECT MAX(price) FROM books). `span` includes the parentheses. */
	| { kind: 'subquery'; query: Query; span: Span }
	/** EXISTS (SELECT …); NOT EXISTS is a NOT around it. */
	| { kind: 'exists'; query: Query; span: Span }
	/** x [NOT] IN (SELECT …) */
	| { kind: 'inQuery'; expr: Expr; query: Query; not: boolean; span: Span }
	/**
	 * A window function: ROW_NUMBER() OVER (…), SUM(x) OVER (…). `fn` is a 'call' (ranking, LAG, …) or
	 * an 'agg'. `span` covers the function and its OVER clause.
	 */
	| { kind: 'window'; fn: WindowFn; over: WindowSpec; span: Span };

export type WindowFn = Extract<Expr, { kind: 'call' | 'agg' }>;

export interface FrameBound {
	kind: 'unboundedPreceding' | 'preceding' | 'currentRow' | 'following' | 'unboundedFollowing';
	/** n PRECEDING / n FOLLOWING */
	n?: number;
}

export interface WindowSpec {
	partitionBy: Expr[];
	orderBy: OrderItem[];
	/** ROWS / RANGE BETWEEN … AND …; missing = the default frame. */
	frame?: { unit: 'ROWS' | 'RANGE'; start: FrameBound; end: FrameBound };
}

/** The expression kinds that run a subquery. */
export type SubqueryExpr = Extract<Expr, { kind: 'subquery' | 'exists' | 'inQuery' }>;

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
	/** The table's name; for a derived table its alias (or '' without one). */
	table: string;
	alias?: string;
	/** FROM (SELECT …) AS alias: a derived table, and where its parentheses are. */
	subquery?: Query;
	subquerySpan?: Span;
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
	/** Missing in SELECT 1 + 1: one row without columns. */
	from?: TableRef;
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

export interface Cte {
	name: string;
	/** WITH name (a, b) AS …: new names for the result columns. */
	columns: string[];
	query: Query;
	/** `name AS (…)`, for highlighting. */
	span: Span;
}

export type SetOpName = 'UNION' | 'INTERSECT' | 'EXCEPT';

export interface SetOpLink {
	op: SetOpName;
	all: boolean;
	/** The operator keyword(s), for highlighting. */
	span: Span;
}

export interface Query {
	with: Cte[];
	/** One SELECT, or several combined: selects[i] ops[i] selects[i + 1]. */
	selects: SelectStmt[];
	ops: SetOpLink[];
	/** ORDER BY / LIMIT of a compound query apply to the combined result. With one SELECT they sit in it. */
	orderBy: OrderItem[];
	limit?: number;
	offset?: number;
	spans: Partial<Record<'with' | 'orderBy' | 'limit', Span>>;
}

/** RETURNING items: the rows a statement inserted, changed or deleted, handed back like a SELECT. */
export interface Returning {
	items: SelectItem[];
	span: Span;
}

export interface SetItem {
	column: string;
	/** SET t.column = …: the qualifier as written (PostgreSQL and SQLite refuse one). */
	table?: string;
	expr: Expr;
	span: Span;
}

/**
 * What an INSERT does with a row whose key is already taken: ON CONFLICT [(columns)] DO NOTHING |
 * DO UPDATE SET … [WHERE …] (PostgreSQL, SQLite), or ON DUPLICATE KEY UPDATE … / INSERT IGNORE (MySQL).
 */
export interface OnConflict {
	style: 'conflict' | 'duplicateKey' | 'ignore';
	/** The key named in ON CONFLICT (…); empty: any primary key or UNIQUE column. */
	target: string[];
	action: 'nothing' | 'update';
	sets: SetItem[];
	/** DO UPDATE … WHERE: only rows where it is TRUE get updated. */
	where?: Expr;
	span: Span;
}

/** INSERT INTO table [AS alias] [(columns)] VALUES (…), (…) | query [ON CONFLICT …] [RETURNING …]. */
export interface InsertStmt {
	kind: 'insert';
	table: string;
	/** INSERT INTO table AS alias (PostgreSQL, SQLite): the name ON CONFLICT and RETURNING use. */
	alias?: string;
	/** The column list as written; empty means every column of the table, in order. */
	columns: string[];
	/** VALUES rows (an item may be DEFAULT), or the query whose rows are inserted. */
	values?: Expr[][];
	/** INSERT INTO table DEFAULT VALUES: one row of defaults (PostgreSQL, SQLite). */
	defaultValues?: boolean;
	query?: Query;
	/** MySQL: VALUES (…) AS new, the name of the new row in ON DUPLICATE KEY UPDATE. */
	rowAlias?: string;
	conflict?: OnConflict;
	returning?: Returning;
	spans: { insert: Span; values?: Span; query?: Span; rowAlias?: Span };
}

/**
 * UPDATE table [alias] SET column = expr, … [FROM …] [WHERE …], or MySQL's UPDATE table JOIN … ON …
 * SET … [WHERE …]: the other tables are joins after the target (FROM's first table as a comma join).
 */
export interface UpdateStmt {
	kind: 'update';
	table: TableRef;
	/** Tables joined to the target: UPDATE … FROM (PostgreSQL, SQLite) or UPDATE … JOIN / , (MySQL). */
	joins: Join[];
	joinStyle?: 'from' | 'join';
	sets: SetItem[];
	where?: Expr;
	/** The alias was written without AS (SQLite rejects that here). */
	bareAlias?: boolean;
	returning?: Returning;
	spans: { update: Span; set: Span; where?: Span };
}

/** DELETE FROM table [alias] [WHERE …]. */
export interface DeleteStmt {
	kind: 'delete';
	table: TableRef;
	where?: Expr;
	bareAlias?: boolean;
	returning?: Returning;
	spans: { delete: Span; where?: Span };
}

export type DmlStmt = InsertStmt | UpdateStmt | DeleteStmt;

/** A foreign key: REFERENCES table [(column)] [ON DELETE CASCADE | SET NULL | RESTRICT | NO ACTION]. */
export interface ReferenceSpec {
	table: string;
	column?: string;
	onDelete?: 'cascade' | 'set null';
}

/** One column in CREATE TABLE or ALTER TABLE … ADD COLUMN. */
export interface ColumnSpec {
	name: string;
	/** The type as written, upper case, e.g. 'VARCHAR(40)'; its name and numbers separately. */
	declared: string;
	typeName: string;
	args: number[];
	notNull: boolean;
	primaryKey: boolean;
	unique: boolean;
	default?: Expr;
	/** CHECK (…): the expression and its source text. */
	check?: { expr: Expr; text: string };
	references?: ReferenceSpec;
	/** How the column is numbered automatically, as written. */
	auto?: 'identity' | 'identityAlways' | 'serial' | 'autoIncrement' | 'autoincrement';
	span: Span;
}

/** A table constraint, in CREATE TABLE or ALTER TABLE … ADD [CONSTRAINT name] …. */
export type TableConstraint =
	| { kind: 'primaryKey'; columns: string[] }
	| { kind: 'unique'; columns: string[] }
	| { kind: 'check'; expr: Expr; text: string }
	| { kind: 'foreignKey'; columns: string[]; ref: ReferenceSpec };

/**
 * CREATE TABLE [IF NOT EXISTS] name (columns and table constraints), or CREATE TABLE name AS query:
 * a table made from the query's result (no columns written then).
 */
export interface CreateTableStmt {
	kind: 'create';
	table: string;
	ifNotExists: boolean;
	columns: ColumnSpec[];
	primaryKey?: string[];
	uniques: string[][];
	foreignKeys: (ReferenceSpec & { columns: string[] })[];
	checks: { expr: Expr; text: string }[];
	/** CONSTRAINT name before a table constraint: constraint key (see `constraintKey`) → name. */
	names?: Record<string, string>;
	query?: Query;
	spans: { create: Span; body: Span };
}

/** How a constraint is found in TableDef.constraintNames: 'pk', 'unique:a,b', 'check:<text>', 'fk:col'. */
export function constraintKey(c: TableConstraint): string {
	switch (c.kind) {
		case 'primaryKey':
			return 'pk';
		case 'unique':
			return `unique:${c.columns.join(',')}`;
		case 'check':
			return `check:${c.text}`;
		case 'foreignKey':
			return `fk:${c.columns[0]}`;
	}
}

/** DROP TABLE [IF EXISTS] name. */
export interface DropTableStmt {
	kind: 'drop';
	table: string;
	ifExists: boolean;
	spans: { drop: Span };
}

export type AlterAction =
	| { kind: 'addColumn'; column: ColumnSpec }
	| { kind: 'dropColumn'; column: string }
	| { kind: 'renameColumn'; from: string; to: string }
	| { kind: 'renameTable'; to: string }
	| { kind: 'addConstraint'; constraint: TableConstraint; name?: string }
	/**
	 * ALTER [COLUMN] c [SET DATA] TYPE t [USING expr] (PostgreSQL) or MODIFY [COLUMN] c t … (MySQL, the
	 * whole column definition). `typeSpan`: from TYPE / SET to the end, for MySQL's error.
	 */
	| {
			kind: 'alterType';
			column: string;
			spec: ColumnSpec;
			using?: Expr;
			style: 'alter' | 'modify';
			setData: boolean;
			typeSpan: Span;
	  };

/**
 * ALTER TABLE name ADD COLUMN … | ADD [CONSTRAINT n] … | DROP COLUMN … | RENAME COLUMN … TO … |
 * RENAME TO … | ALTER COLUMN … TYPE … | MODIFY ….
 */
export interface AlterTableStmt {
	kind: 'alter';
	table: string;
	action: AlterAction;
	spans: { alter: Span; action: Span };
}

export type DdlStmt = CreateTableStmt | DropTableStmt | AlterTableStmt;
export type Statement = Query | DmlStmt | DdlStmt;

export function isDml(s: Statement): s is DmlStmt {
	return 'kind' in s && (s.kind === 'insert' || s.kind === 'update' || s.kind === 'delete');
}

export function isDdl(s: Statement): s is DdlStmt {
	return 'kind' in s && (s.kind === 'create' || s.kind === 'drop' || s.kind === 'alter');
}

/** The table a statement changes (undefined for a query). */
export function changedTable(s: Statement): string | undefined {
	if (!('kind' in s)) return undefined;
	if (s.kind === 'update' || s.kind === 'delete') return s.table.table;
	return s.table;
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
		case 'inQuery':
			return [e.expr];
		case 'window':
			// The function's arguments, not the function: in SUM(COUNT(*)) OVER (), COUNT(*) is an aggregate.
			return [
				...(e.fn.kind === 'agg' ? (e.fn.arg ? [e.fn.arg] : []) : e.fn.args),
				...e.over.partitionBy,
				...e.over.orderBy.map((o) => o.expr)
			];
		default:
			return [];
	}
}

/** Every column reference in an expression (not looking inside subqueries). */
export function columnsIn(e: Expr | undefined): Extract<Expr, { kind: 'column' }>[] {
	if (!e) return [];
	if (e.kind === 'column') return [e];
	return children(e).flatMap(columnsIn);
}

/** Every subquery in an expression (not looking inside subqueries). */
export function subqueriesIn(e: Expr | undefined): SubqueryExpr[] {
	if (!e) return [];
	if (e.kind === 'subquery' || e.kind === 'exists') return [e];
	if (e.kind === 'inQuery') return [e, ...subqueriesIn(e.expr)];
	return children(e).flatMap(subqueriesIn);
}

/** Every aggregate in an expression (not looking inside aggregates or subqueries). */
export function aggregatesIn(e: Expr | undefined): Extract<Expr, { kind: 'agg' }>[] {
	if (!e) return [];
	if (e.kind === 'agg') return [e];
	return children(e).flatMap(aggregatesIn);
}

/** Every window function in an expression (not looking inside subqueries). */
export function windowsIn(e: Expr | undefined): Extract<Expr, { kind: 'window' }>[] {
	if (!e) return [];
	if (e.kind === 'window') return [e];
	return children(e).flatMap(windowsIn);
}

/** Structural equality, ignoring source positions. */
export function sameExpr(a: Expr, b: Expr): boolean {
	const strip = (k: string, v: unknown) => (k === 'span' ? undefined : v);
	return JSON.stringify(a, strip) === JSON.stringify(b, strip);
}
