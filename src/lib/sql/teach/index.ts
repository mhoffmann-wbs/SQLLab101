export { runTeach, asStatementResult } from './run.ts';
export type {
	Step,
	StepKind,
	StepScope,
	StepTable,
	StepRow,
	StepColumn,
	TeachRun,
	RowState
} from './run.ts';
export { TeachError } from './lexer.ts';
export { parse, parseStatement } from './parser.ts';
export { isDml, isDdl, changedTable } from './ast.ts';
export { applyScript, splitStatements } from './script.ts';
