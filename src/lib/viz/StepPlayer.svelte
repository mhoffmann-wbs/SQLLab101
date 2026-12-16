<!--
	Steps through a query in SQL's logical order (FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT →
	DISTINCT → ORDER BY → LIMIT → result) with the teaching engine. Steps of a CTE, a subquery or one
	SELECT of a UNION are grouped under a label. `sql` can be a per-dialect snippet; the
	query follows the dialect switch until you edit it. Highlights the active clause in the query, shows the table of each
	step and explains it. The query can be edited; the steps update as you type.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { currentLang, t, type MessageKey } from '#lib/i18n/index.ts';
	import { bookshop, type TableDef } from '#lib/sql/dataset/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { textFor, type SqlSnippet } from '#lib/sql/dialects/snippet.ts';
	import {
		runTeach,
		TeachError,
		isDdl,
		changedTable,
		applyScript,
		type Step,
		type StepScope,
		type TeachRun
	} from '#lib/sql/teach/index.ts';
	import { formatCell } from './format.ts';
	import { dialectNames } from '#lib/sql/types.ts';
	import type { SqlEditor } from '#lib/editor/codemirror.ts';
	import TableView from './TableView.svelte';

	interface Props {
		sql: SqlSnippet;
		editable?: boolean;
		tables?: TableDef[];
		/** Statements that run first, e.g. the CREATE TABLE of a table the query uses. */
		setup?: SqlSnippet;
		/** Step to open first (default: the first step). */
		start?: Step['kind'] | 'result';
	}
	let { sql, editable = true, tables: given = bookshop, setup, start }: Props = $props();
	// The tables after the setup script (on the teaching engine, in the current dialect).
	const tables = $derived(
		setup
			? applyScript(textFor(setup, dialect.current), { dialect: dialect.current, tables: given })
			: given
	);

	const lang = $derived(currentLang());
	const original = $derived(textFor(sql, dialect.current));
	let query = $state(untrack(() => original));
	let edited = $state(false);
	let editing = $state(false);
	// Follow the dialect switch until you edit the query.
	$effect(() => {
		const o = original;
		untrack(() => {
			if (edited || query === o) return;
			query = o;
			editor?.setText(o);
		});
	});
	let duration = $state(400);
	let playing = $state(false);

	type Attempt = { run: TeachRun; error?: undefined } | { run?: undefined; error: TeachError };
	const attempt: Attempt = $derived.by(() => {
		try {
			return { run: runTeach(query, { dialect: dialect.current, tables }) };
		} catch (e) {
			if (e instanceof TeachError) return { error: e };
			throw e;
		}
	});
	// While you type, keep showing the last query that worked.
	let lastGood = $state<TeachRun | null>(null);
	$effect(() => {
		if (attempt.run) lastGood = attempt.run;
	});
	const run = $derived(attempt.run ?? lastGood);

	type Stage = { kind: Step['kind'] | 'result'; step?: Step };
	const stages: Stage[] = $derived(
		run
			? [...run.steps.map((step) => ({ kind: step.kind, step })), { kind: 'result' as const }]
			: []
	);
	let index = $state(0);
	// Open at `start` once; afterwards keep the same kind of step when the query changes.
	let startApplied = false;
	let lastKind: Stage['kind'] = 'from';
	$effect(() => {
		const list = stages;
		untrack(() => {
			const wanted = !startApplied && start ? start : lastKind;
			startApplied = true;
			const i = list.findIndex((s) => s.kind === wanted);
			index = i >= 0 ? i : Math.min(index, Math.max(0, list.length - 1));
		});
	});
	const stage = $derived(stages[index]);

	// Consecutive steps of the same CTE / subquery / SELECT form one group of chips.
	type ChipGroup = { scope?: StepScope; items: { s: Stage; i: number }[] };
	const chipGroups: ChipGroup[] = $derived.by(() => {
		const list: ChipGroup[] = [];
		stages.forEach((s, i) => {
			const scope = s.step?.scope;
			const last = list.at(-1);
			if (last && last.scope === scope) last.items.push({ s, i });
			else list.push({ scope, items: [{ s, i }] });
		});
		return list;
	});
	function scopeLabel(scope: StepScope): string {
		switch (scope.kind) {
			case 'cte':
				return `WITH ${scope.name}`;
			case 'derived':
				return scope.name
					? t(lang, 'step.scopeDerived', { name: scope.name })
					: t(lang, 'step.scopeSubquery');
			case 'subquery':
				return t(lang, 'step.scopeSubquery');
			case 'branch':
				return t(lang, 'step.scopeBranch', { n: scope.n ?? 1 });
		}
	}
	$effect(() => {
		lastKind = stage?.kind ?? 'from';
	});

	const labels: Record<Stage['kind'], MessageKey> = {
		from: 'step.from',
		where: 'step.where',
		select: 'step.select',
		join: 'step.join',
		groupBy: 'step.groupBy',
		having: 'step.having',
		distinct: 'step.distinct',
		orderBy: 'step.orderBy',
		limit: 'step.limit',
		subquery: 'step.subResult',
		window: 'step.window',
		setop: 'step.result',
		values: 'step.values',
		conflict: 'step.conflict',
		insert: 'step.insert',
		update: 'step.set',
		delete: 'step.delete',
		cascade: 'step.cascade',
		returning: 'step.returning',
		create: 'step.create',
		alter: 'step.alter',
		drop: 'step.drop',
		result: 'step.result'
	};

	/** A join step is labelled with its kind: JOIN, LEFT JOIN, … */
	function label(s: Stage): string {
		const j = s.step?.join;
		if (j) return j.type === 'inner' ? 'JOIN' : `${j.type.toUpperCase()} JOIN`;
		const op = s.step?.setop;
		if (op) return op.all ? `${op.op} ALL` : op.op;
		if (s.kind === 'conflict' && s.step?.upsert?.style === 'duplicateKey')
			return 'ON DUPLICATE KEY';
		if (s.kind === 'conflict' && s.step?.upsert?.style === 'ignore') return 'INSERT IGNORE';
		if (s.kind === 'from' && s.step?.dml === 'update') return 'UPDATE';
		if (s.kind === 'result' && run && 'kind' in run.statement) return t(lang, 'step.tableAfter');
		return t(lang, labels[s.kind]);
	}

	/** A first line when the step opens a CTE, subquery or SELECT of a UNION. */
	function entry(s: Stage): string[] {
		const scope = s.step?.scope;
		const prev = stages[stages.indexOf(s) - 1];
		if (!scope || prev?.step?.scope === scope || s.kind === 'subquery') return [];
		switch (scope.kind) {
			case 'cte':
				return [t(lang, 'step.enterCte', { name: scope.name ?? '' })];
			case 'branch':
				return [t(lang, 'step.enterBranch', { n: scope.n ?? 1 })];
			default:
				return [t(lang, 'step.enterSubquery')];
		}
	}

	/** The table an INSERT / UPDATE / DELETE or CREATE / ALTER / DROP TABLE changes. */
	const dmlTable = (r: TeachRun): string => changedTable(r.statement) ?? '';
	const hasWhere = (r: TeachRun) => r.steps.some((x) => x.kind === 'where' && x.depth === 0);
	/** Explanations that differ between UPDATE and DELETE: '<base>.update' / '<base>.delete'. */
	const dmlKey = (base: string, kind: string) => `${base}.${kind}` as MessageKey;

	function explain(s: Stage, r: TeachRun): string[] {
		return [...entry(s), ...explainStep(s, r)];
	}

	function explainStep(s: Stage, r: TeachRun): string[] {
		const step = s.step;
		if (!step && isDdl(r.statement) && r.statement.kind === 'drop')
			return [t(lang, 'step.explainDropped', { table: dmlTable(r) })];
		if (!step && 'kind' in r.statement) {
			const st = r.statement;
			const name =
				st.kind === 'alter' && st.action.kind === 'renameTable' ? st.action.to : dmlTable(r);
			const n = r.result.rows.length;
			const key = r.returned ? 'step.explainAfterReturning' : 'step.explainAfter';
			return [t(lang, n === 1 ? `${key}One` : key, { table: name, n })];
		}
		if (!step) {
			const n = r.result.rows.length;
			const c = r.result.columns.length;
			return [
				n === 1 ? t(lang, 'step.explainResultOne', { c }) : t(lang, 'step.explainResult', { n, c })
			];
		}
		switch (step.kind) {
			case 'from':
				if (step.dml && step.stmt?.joins.length)
					return [
						t(lang, 'step.explainFromUpdateJoin', {
							n: step.view.rows.length,
							table: dmlTable(r)
						})
					];
				if (step.dml)
					return [
						t(lang, step.dml === 'update' ? 'step.explainFromUpdate' : 'step.explainFromDelete', {
							n: step.view.rows.length,
							table: dmlTable(r)
						}),
						...(step.stmt?.where ? [] : [t(lang, dmlKey('step.explainNoWhere', step.dml))])
					];
				return [
					t(lang, 'step.explainFrom', {
						n: step.view.rows.length,
						table: step.stmt?.from?.table || t(lang, 'step.theSubquery')
					})
				];
			case 'where': {
				const v = step.view.rows.map((x) => x.verdict);
				const u = v.filter((x) => x === null).length;
				const nt = v.filter((x) => x === true).length;
				const nf = v.filter((x) => x === false).length;
				if (step.dml === 'update' || step.dml === 'delete') {
					const joined = step.stmt?.joins.length;
					const lines = [
						joined
							? t(lang, 'step.explainWhereUpdateJoin', { t: nt, f: nf + u, table: dmlTable(r) })
							: t(lang, dmlKey('step.explainWhereDml', step.dml), { t: nt, f: nf + u })
					];
					if (u) lines.push(t(lang, dmlKey('step.explainWhereDmlNull', step.dml), { u }));
					if (step.correlated) lines.push(t(lang, 'step.explainCorrelated'));
					return lines;
				}
				const lines = [
					t(lang, nt === 1 || nf === 1 ? 'step.explainWhereOne' : 'step.explainWhere', {
						t: nt,
						f: nf
					})
				];
				if (u)
					lines.push(
						u === 1 ? t(lang, 'step.explainWhereNullOne') : t(lang, 'step.explainWhereNull', { u })
					);
				if (step.correlated) lines.push(t(lang, 'step.explainCorrelated'));
				return lines;
			}
			case 'join': {
				const j = step.join!;
				const k = step.out.rows.length;
				if (j.type === 'cross') {
					const n = r.steps[r.steps.indexOf(step) - 1].out.rows.length;
					return [t(lang, 'step.explainCross', { table: j.table, n, m: n ? k / n : 0, k })];
				}
				const lines = [t(lang, 'step.explainJoin', { table: j.table, k })];
				const d = step.view.rows.filter((x) => x.state === 'dropped').length;
				const p = step.view.rows.filter((x) => x.state === 'padded').length;
				if (p) lines.push(t(lang, 'step.explainJoinPadded', { p }));
				if (d) lines.push(t(lang, 'step.explainJoinDropped', { d }));
				return lines;
			}
			case 'groupBy': {
				const g = step.groups ?? 0;
				return [g === 1 ? t(lang, 'step.explainGroupOne') : t(lang, 'step.explainGroup', { g })];
			}
			case 'having': {
				const n = step.groups ?? 0;
				const kept = step.view.rows.filter((x) => x.state === 'kept').length;
				return [
					t(lang, 'step.explainHaving', { t: kept, n }),
					...(step.correlated ? [t(lang, 'step.explainCorrelated')] : [])
				];
			}
			case 'select': {
				const corr = step.correlated ? [t(lang, 'step.explainCorrelatedSelect')] : [];
				if (step.groups !== undefined) {
					return [
						t(
							lang,
							step.stmt?.groupBy.length ? 'step.explainSelectGroups' : 'step.explainSelectAll'
						),
						...corr
					];
				}
				return [
					t(lang, 'step.explainSelect'),
					...(step.stmt?.items.some((i) => i.kind === 'star')
						? [t(lang, 'step.explainSelectStar')]
						: []),
					...corr
				];
			}
			case 'subquery': {
				const sub = step.sub!;
				const n = step.out.rows.length;
				switch (sub.kind) {
					case 'cte':
						return [t(lang, 'step.explainSubCte', { name: sub.name ?? '', n })];
					case 'table':
						return [
							sub.name
								? t(lang, 'step.explainSubTable', { name: sub.name, n })
								: t(lang, 'step.explainSubTableNoName', { n })
						];
					case 'list':
						return [t(lang, 'step.explainSubList', { n })];
					case 'exists':
						return [t(lang, n ? 'step.explainSubExistsTrue' : 'step.explainSubExistsFalse', { n })];
					case 'scalar': {
						if (n === 0) return [t(lang, 'step.explainSubScalarNone')];
						const col = step.out.columns[0];
						const v = formatCell(step.out.rows[0].cells[0], col?.decimals);
						return [
							t(lang, 'step.explainSubScalar', { v }),
							...(n > 1 ? [t(lang, 'step.explainSubScalarMany', { n })] : [])
						];
					}
				}
				return [];
			}
			case 'window': {
				const w = step.window!;
				const lines = [t(lang, 'step.explainWindow')];
				if (w.partitions > 1)
					lines.push(t(lang, 'step.explainWindowPartitions', { p: w.partitions }));
				if (w.ordered) lines.push(t(lang, 'step.explainWindowOrder'));
				if (w.running) lines.push(t(lang, 'step.explainWindowRunning'));
				if (w.frame) lines.push(t(lang, 'step.explainWindowFrame'));
				return lines;
			}
			case 'setop': {
				const op = step.setop!;
				const a = step.view.rows.filter((x) => op.left.includes(x.source ?? 0)).length;
				const b = step.view.rows.length - a;
				const k = step.out.rows.length;
				const key =
					op.op === 'UNION'
						? op.all
							? 'step.explainUnionAll'
							: 'step.explainUnion'
						: op.op === 'INTERSECT'
							? 'step.explainIntersect'
							: 'step.explainExcept';
				const lines = [t(lang, key, { a, b, k })];
				if (op.all && op.op !== 'UNION') lines.push(t(lang, 'step.explainSetopAll'));
				lines.push(t(lang, 'step.explainSetopNames'));
				return lines;
			}
			case 'distinct': {
				const d = step.view.rows.filter((x) => x.state === 'duplicate').length;
				return [
					d === 0
						? t(lang, 'step.explainDistinctNone')
						: d === 1
							? t(lang, 'step.explainDistinctOne')
							: t(lang, 'step.explainDistinct', { d })
				];
			}
			case 'orderBy': {
				const lines = [t(lang, 'step.explainOrder')];
				if (step.view.columns.some((c) => c.extra)) lines.push(t(lang, 'step.explainOrderExtra'));
				if (step.view.rows.some((x) => x.cells.some((c) => c === null)))
					lines.push(t(lang, 'step.explainOrderNulls'));
				return lines;
			}
			case 'values': {
				const k = step.out.rows.length;
				const lines = [t(lang, k === 1 ? 'step.explainValuesOne' : 'step.explainValues', { k })];
				if (step.view.columns.some((c) => !c.target)) lines.push(t(lang, 'step.explainValuesNull'));
				return lines;
			}
			case 'conflict': {
				const u = step.upsert!;
				const table = dmlTable(r);
				const st = r.statement;
				const lines = [
					u.style === 'ignore'
						? t(lang, 'step.explainIgnore', { table })
						: u.style === 'duplicateKey'
							? t(lang, 'step.explainDuplicateKey', { table })
							: u.target.length
								? t(lang, 'step.explainConflictTarget', { key: u.target.join(', '), table })
								: t(lang, 'step.explainConflictAny', { table }),
					u.action === 'nothing'
						? t(lang, 'step.explainConflictSkipCounts', { i: u.inserted, s: u.skipped })
						: t(lang, 'step.explainConflictCounts', { i: u.inserted, u: u.updated, s: u.skipped })
				];
				if (u.style === 'ignore') return lines;
				if (u.action === 'nothing') lines.push(t(lang, 'step.explainConflictNothing'));
				else if (u.style === 'conflict') lines.push(t(lang, 'step.explainConflictUpdate'));
				else if ('kind' in st && st.kind === 'insert' && st.rowAlias)
					lines.push(t(lang, 'step.explainDuplicateUpdate', { alias: st.rowAlias }));
				return lines;
			}
			case 'returning':
				return [
					t(lang, dmlKey('step.explainReturning', step.dml ?? 'insert'), {
						k: step.out.rows.length
					})
				];
			case 'insert': {
				const k = step.affected ?? 0;
				const u = step.upsert;
				if (u) {
					const lines = [
						t(lang, 'step.explainUpsert', {
							i: u.inserted,
							u: u.updated,
							k,
							table: dmlTable(r),
							n: step.out.rows.length
						})
					];
					if (dialect.current === 'mysql')
						lines.push(t(lang, 'step.explainUpsertMysql', { m: u.mysql }));
					return lines;
				}
				return [
					t(lang, k === 1 ? 'step.explainInsertOne' : 'step.explainInsert', {
						k,
						table: dmlTable(r),
						n: step.out.rows.length
					})
				];
			}
			case 'update': {
				const k = step.affected ?? 0;
				const joined = r.steps.some((x) => x.kind === 'join' && x.depth === 0);
				const lines = [
					joined
						? t(lang, k === 1 ? 'step.explainSetJoinOne' : 'step.explainSetJoin', {
								k,
								table: dmlTable(r)
							})
						: hasWhere(r)
							? t(lang, k === 1 ? 'step.explainSetOne' : 'step.explainSet', { k })
							: t(lang, 'step.explainSetAll', { k })
				];
				if (step.ambiguous)
					lines.push(
						t(
							lang,
							step.ambiguous === 1 ? 'step.explainSetAmbiguousOne' : 'step.explainSetAmbiguous',
							{
								a: step.ambiguous,
								table: dmlTable(r)
							}
						)
					);
				const u = step.unchanged;
				if (u)
					lines.push(
						t(lang, u === 1 ? 'step.explainSetUnchangedOne' : 'step.explainSetUnchanged', { u })
					);
				return lines;
			}
			case 'delete': {
				const k = step.affected ?? 0;
				const n = step.out.rows.length;
				return [
					hasWhere(r)
						? t(lang, k === 1 ? 'step.explainDeleteOne' : 'step.explainDelete', { k, n })
						: t(lang, 'step.explainDeleteAllRows', { k }),
					...(n === 0 ? [t(lang, 'step.explainDeleteAll')] : [])
				];
			}
			case 'cascade': {
				const c = step.cascade!;
				const lines: string[] = [];
				if (c.deleted) lines.push(t(lang, 'step.explainCascade', { k: c.deleted, table: c.table }));
				if (c.nulled) lines.push(t(lang, 'step.explainSetNull', { k: c.nulled, table: c.table }));
				return lines;
			}
			case 'create': {
				const table = dmlTable(r);
				if (step.existed) return [t(lang, 'step.explainCreateExists', { table })];
				if (step.ddl?.kind === 'create' && step.ddl.query)
					return [
						t(lang, 'step.explainCreateAs', {
							table,
							n: step.view.rows.length,
							c: step.view.columns.length
						})
					];
				return [
					t(lang, 'step.explainCreate', { table, c: step.view.columns.length }),
					t(lang, 'step.explainCreateBadges')
				];
			}
			case 'drop': {
				const table = dmlTable(r);
				if (!step.view.columns.length) return [t(lang, 'step.explainDropMissing', { table })];
				return [t(lang, 'step.explainDrop', { table, n: step.view.rows.length })];
			}
			case 'alter': {
				const st = step.ddl!;
				if (st.kind !== 'alter') return [];
				const a = st.action;
				const table = st.table;
				switch (a.kind) {
					case 'addColumn': {
						const fill = step.out.rows[0]?.cells.at(-1) ?? null;
						return [
							t(lang, 'step.explainAddColumn', { table, column: a.column.name }),
							fill === null
								? t(lang, 'step.explainAddColumnNull')
								: t(lang, 'step.explainAddColumnValue', { v: formatCell(fill) })
						];
					}
					case 'dropColumn':
						return [t(lang, 'step.explainDropColumn', { table, column: a.column })];
					case 'renameColumn':
						return [t(lang, 'step.explainRenameColumn', { from: a.from, to: a.to })];
					case 'renameTable':
						return [t(lang, 'step.explainRenameTable', { from: table, to: a.to })];
					case 'addConstraint': {
						const c = a.constraint;
						const rule =
							c.kind === 'check'
								? `CHECK (${c.text})`
								: c.kind === 'primaryKey'
									? `PRIMARY KEY (${c.columns.join(', ')})`
									: c.kind === 'unique'
										? `UNIQUE (${c.columns.join(', ')})`
										: `FOREIGN KEY (${c.columns[0]}) → ${c.ref.table}`;
						return [t(lang, 'step.explainAddConstraint', { table, rule })];
					}
					case 'alterType': {
						const k = step.view.rows.filter((x) => x.state === 'changed').length;
						const key = a.style === 'modify' ? 'step.explainModify' : 'step.explainAlterType';
						return [
							t(lang, key, { column: a.column, type: a.spec.declared }),
							...(k
								? [
										t(
											lang,
											k === 1 ? 'step.explainAlterTypeChangedOne' : 'step.explainAlterTypeChanged',
											{ k }
										)
									]
								: [])
						];
					}
				}
				return [];
			}
			case 'limit': {
				const lines: string[] = [];
				if (step.offset) lines.push(t(lang, 'step.explainOffset', { o: step.offset }));
				lines.push(
					t(lang, 'step.explainLimit', { k: step.out.rows.length, n: step.view.rows.length })
				);
				return lines;
			}
		}
	}

	// The query split around the active clause, for highlighting.
	const parts = $derived.by(() => {
		const span = stage?.step?.span;
		if (!run || !span || attempt.error) return null;
		return {
			before: query.slice(0, span.start),
			active: query.slice(span.start, span.end),
			after: query.slice(span.end)
		};
	});

	// --- controls ---
	let timer: ReturnType<typeof setInterval> | undefined;
	function stop() {
		playing = false;
		clearInterval(timer);
	}
	function play() {
		if (playing) return stop();
		if (index >= stages.length - 1) index = 0;
		playing = true;
		timer = setInterval(() => {
			if (index >= stages.length - 1) stop();
			else index++;
		}, 1700);
	}

	// --- editor ---
	let host = $state<HTMLDivElement>();
	let editor: SqlEditor | null = null;
	let debounce: ReturnType<typeof setTimeout> | undefined;
	async function startEditing() {
		stop();
		editing = true;
		const { createSqlEditor } = await import('#lib/editor/codemirror.ts');
		if (!host) return;
		editor = createSqlEditor({
			parent: host,
			text: query,
			dialect: dialect.current,
			label: t(lang, 'sql.editorLabel'),
			onRun: () => {},
			onChange: (text) => {
				clearTimeout(debounce);
				edited = text !== untrack(() => original);
				debounce = setTimeout(() => (query = text), 250);
			}
		});
		editor.view.focus();
	}
	function stopEditing() {
		clearTimeout(debounce);
		if (editor) query = editor.getText();
		editor?.destroy();
		editor = null;
		editing = false;
	}
	function resetQuery() {
		query = original;
		edited = false;
		editor?.setText(original);
	}

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) duration = 0;
		return () => {
			stop();
			editor?.destroy();
		};
	});
</script>

{#snippet chip(s: Stage, i: number)}
	<button
		class:active={i === index}
		class:done={i < index}
		aria-current={i === index ? 'step' : undefined}
		onclick={() => {
			stop();
			index = i;
		}}
	>
		{label(s)}
	</button>
{/snippet}

<div class="player panel">
	<div class="query">
		{#if editing}
			<div class="editor" bind:this={host}></div>
		{:else}
			<pre class="sql"><code
					>{#if parts}{parts.before}<mark>{parts.active}</mark
						>{parts.after}{:else}{query}{/if}</code
				></pre>
		{/if}
		{#if editable}
			<div class="query-actions">
				{#if editing}
					<button onclick={stopEditing}>{t(lang, 'step.done')}</button>
				{:else}
					<button onclick={startEditing}>✎ {t(lang, 'step.edit')}</button>
				{/if}
				{#if edited}
					<button onclick={resetQuery}>{t(lang, 'step.reset')}</button>
				{/if}
			</div>
		{/if}
	</div>

	{#if attempt.error}
		{@const e = attempt.error}
		<div class="problem" class:info={e.kind === 'unsupported'} role="status">
			{#if e.kind === 'syntax'}
				<strong>{t(lang, 'step.syntaxError')}:</strong> {e.message}
			{:else if e.kind === 'unsupported'}
				{t(lang, 'step.unsupported')} <span class="detail">({e.message})</span>
			{:else}
				<strong>{t(lang, 'step.runtimeError', { engine: dialectNames[dialect.current] })}:</strong>
				<code>{e.message}</code>
			{/if}
		</div>
	{/if}
	{#if dialect.current === 'mysql'}
		<p class="mysql">{t(lang, 'step.mysqlRules')}</p>
	{/if}

	{#if run && stage}
		<div class="stages" role="group" aria-label={t(lang, 'step.steps')}>
			<ol>
				{#each chipGroups as g, gi (gi)}
					{#if g.scope}
						<li class="scope">
							<span class="scope-label">{scopeLabel(g.scope)}</span>
							<ol>
								{#each g.items as { s, i } (i)}
									<li>{@render chip(s, i)}</li>
								{/each}
							</ol>
						</li>
					{:else}
						{#each g.items as { s, i } (i)}
							<li>{@render chip(s, i)}</li>
						{/each}
					{/if}
				{/each}
			</ol>
		</div>

		<div class="explain" aria-live="polite">
			{#each explain(stage, run) as line, i (i)}<p>{line}</p>{/each}
		</div>

		<TableView
			table={stage.step?.view ?? run.result}
			caption={stage.step?.scope
				? `${scopeLabel(stage.step.scope)}: ${label(stage)}`
				: label(stage)}
			verdicts={stage.kind === 'where' || stage.kind === 'having'}
			groupLabel={stage.kind === 'window' ? t(lang, 'table.partition') : undefined}
			{duration}
		/>

		<div class="controls">
			<button onclick={() => (stop(), (index = Math.max(0, index - 1)))} disabled={index === 0}>
				← <span class="visually-hidden">{t(lang, 'step.prev')}</span>
			</button>
			<button class="primary" onclick={play}>
				{playing ? `❚❚ ${t(lang, 'step.pause')}` : `▶ ${t(lang, 'step.play')}`}
			</button>
			<button
				onclick={() => (stop(), (index = Math.min(stages.length - 1, index + 1)))}
				disabled={index === stages.length - 1}
			>
				<span class="visually-hidden">{t(lang, 'step.next')}</span> →
			</button>
			<span class="count">{index + 1} / {stages.length}</span>
		</div>
	{/if}
</div>

<style>
	.player {
		margin: 1.5rem 0;
		padding: 0.85rem;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.query {
		display: flex;
		gap: 0.5rem;
		align-items: flex-start;
		flex-wrap: wrap;
	}
	.sql,
	.editor {
		flex: 1 1 20rem;
		margin: 0;
		border: 1px solid var(--border);
		border-radius: 6px;
		min-width: 0;
	}
	.sql {
		padding: 0.55rem 0.75rem;
		font: 0.95rem var(--mono);
		white-space: pre-wrap;
		background: var(--surface);
	}
	mark {
		background: color-mix(in srgb, var(--accent) 22%, transparent);
		color: inherit;
		border-radius: 3px;
		padding: 0.05rem 0.1rem;
		outline: 1px solid color-mix(in srgb, var(--accent) 55%, transparent);
	}
	.query-actions {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
	}
	button {
		font: 600 0.85rem var(--font);
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		border-color: var(--accent);
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	button.primary {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
	.problem {
		font-size: 0.9rem;
		padding: 0.45rem 0.7rem;
		border-left: 3px solid var(--critical);
		background: color-mix(in srgb, var(--critical) 8%, transparent);
	}
	.problem.info {
		border-left-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 8%, transparent);
	}
	.detail {
		color: var(--ink-2);
	}
	.mysql {
		margin: 0;
		font-size: 0.85rem;
		color: var(--series-2-ink);
	}
	.stages ol {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0;
		padding: 0;
	}
	.stages li {
		display: flex;
		align-items: center;
	}
	.stages li:not(:last-child)::after {
		content: '→';
		margin-left: 0.3rem;
		color: var(--muted);
	}
	.stages li.scope {
		gap: 0.3rem;
	}
	.stages li.scope > ol {
		padding: 0.2rem 0.3rem;
		border: 1px dashed var(--border);
		border-radius: 6px;
	}
	.scope-label {
		font: 600 0.75rem var(--font);
		color: var(--ink-2);
	}
	.stages button {
		font: 700 0.78rem var(--mono);
		padding: 0.25rem 0.55rem;
	}
	.stages button.done {
		color: var(--ink-2);
	}
	.stages button.active {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
	.explain p {
		margin: 0 0 0.25rem;
	}
	.controls {
		display: flex;
		gap: 0.4rem;
		align-items: center;
	}
	.count {
		margin-left: auto;
		font-size: 0.85rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
</style>
