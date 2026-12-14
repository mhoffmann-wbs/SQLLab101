// Tokenizer for the teaching subset of SQL. Positions are kept so the UI can highlight clauses.

export type TokenType = 'word' | 'quoted' | 'number' | 'string' | 'op' | 'eof';

export interface Token {
	type: TokenType;
	/** For words: upper-cased; for quoted identifiers and strings: the unquoted content. */
	value: string;
	/** The exact source text. */
	raw: string;
	start: number;
	end: number;
}

export class TeachError extends Error {
	constructor(
		message: string,
		/** 'syntax': not valid SQL; 'unsupported': valid SQL the visualiser can't show; 'runtime': fails when run. */
		readonly kind: 'syntax' | 'unsupported' | 'runtime',
		readonly position?: number
	) {
		super(message);
	}
}

const OPS = [
	'::',
	'<>',
	'!=',
	'<=',
	'>=',
	'||',
	'=',
	'<',
	'>',
	'+',
	'-',
	'*',
	'/',
	'%',
	',',
	'(',
	')',
	'.',
	';'
];

export function tokenize(sql: string): Token[] {
	const tokens: Token[] = [];
	let i = 0;
	while (i < sql.length) {
		const ch = sql[i];
		if (/\s/.test(ch)) {
			i++;
			continue;
		}
		if (sql.startsWith('--', i)) {
			while (i < sql.length && sql[i] !== '\n') i++;
			continue;
		}
		if (sql.startsWith('/*', i)) {
			const end = sql.indexOf('*/', i + 2);
			if (end < 0) throw new TeachError('Unclosed comment', 'syntax', i);
			i = end + 2;
			continue;
		}
		const start = i;
		if (/[A-Za-z_]/.test(ch)) {
			while (i < sql.length && /[A-Za-z0-9_]/.test(sql[i])) i++;
			const raw = sql.slice(start, i);
			tokens.push({ type: 'word', value: raw.toUpperCase(), raw, start, end: i });
			continue;
		}
		if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(sql[i + 1] ?? ''))) {
			while (i < sql.length && /[0-9]/.test(sql[i])) i++;
			if (sql[i] === '.' && /[0-9]/.test(sql[i + 1] ?? '')) {
				i++;
				while (i < sql.length && /[0-9]/.test(sql[i])) i++;
			}
			const raw = sql.slice(start, i);
			tokens.push({ type: 'number', value: raw, raw, start, end: i });
			continue;
		}
		if (ch === "'" || ch === '"') {
			let value = '';
			i++;
			for (;;) {
				if (i >= sql.length) {
					throw new TeachError(
						ch === "'" ? 'Unclosed text value: a quote is missing' : 'Unclosed quoted name',
						'syntax',
						start
					);
				}
				if (sql[i] === ch) {
					if (sql[i + 1] === ch) {
						value += ch;
						i += 2;
						continue;
					}
					i++;
					break;
				}
				value += sql[i++];
			}
			tokens.push({
				type: ch === "'" ? 'string' : 'quoted',
				value,
				raw: sql.slice(start, i),
				start,
				end: i
			});
			continue;
		}
		if (ch === '`') throw new TeachError('Backticks quote names only in MySQL', 'unsupported', i);
		const op = OPS.find((o) => sql.startsWith(o, i));
		if (!op) throw new TeachError(`Unexpected character “${ch}”`, 'syntax', i);
		i += op.length;
		tokens.push({ type: 'op', value: op, raw: op, start, end: i });
	}
	tokens.push({ type: 'eof', value: '', raw: '', start: sql.length, end: sql.length });
	return tokens;
}
