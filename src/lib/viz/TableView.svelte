<!--
	One table of a query step (see sql/teach): rows keyed by their stable id, so filtering and sorting
	animate. Row states: kept / dropped (faded, struck through) / duplicate (faded, points to the first row) /
	padded (an outer join kept it and filled NULLs) / lookup (INTERSECT / EXCEPT only compare against it) /
	added (INSERT) / changed (UPDATE: changed cells show the old value struck through).
	Rows with a `group` get a leading group column, rows with a `source` (set operations) a leading
	column with the number of the query they come from.
	Column marks: used (read by the clause), computed (new), extra (only a sort key), sub (what a subquery
	gave per row), table (joins: a coloured top border per source table), target (INSERT / UPDATE set it),
	declared + badges (CREATE / ALTER TABLE: the type and constraints), dropped (DROP COLUMN).
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import { currentLang, t } from '#lib/i18n/index.ts';
	import type { StepTable } from '#lib/sql/teach/index.ts';
	import { formatCell } from './format.ts';

	interface Props {
		table: StepTable;
		caption: string;
		/** Show each row's WHERE verdict in a leading column. */
		verdicts?: boolean;
		/** Animation length in ms (0 for reduced motion). */
		duration?: number;
		/** Maximum height before the table scrolls (CSS length). */
		maxHeight?: string;
		/** Header of the group column (default "Group"; window functions: "Partition"). */
		groupLabel?: string;
	}
	let {
		table,
		caption,
		verdicts = false,
		duration = 400,
		maxHeight = '26rem',
		groupLabel
	}: Props = $props();
	const lang = $derived(currentLang());
	const grouped = $derived(table.rows.some((r) => r.group !== undefined));
	const sourced = $derived(table.rows.some((r) => r.source !== undefined));
	// Joins: one colour per source table, in the order the tables appear.
	const tables = $derived([
		...new Set(table.columns.map((c) => c.table).filter((x) => x !== undefined))
	]);
	const tableColour = (name: string | undefined) =>
		name === undefined ? undefined : `var(--series-${(tables.indexOf(name) % 8) + 1})`;
	const groupColour = (g: number | undefined) =>
		g === undefined ? undefined : `var(--series-${(g % 8) + 1})`;
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable region must be focusable) -->
<div class="wrap" tabindex="0" role="group" aria-label={caption} style:max-height={maxHeight}>
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				{#if verdicts}<th scope="col" class="verdict-col">{t(lang, 'table.verdict')}</th>{/if}
				{#if grouped}<th scope="col" class="group-col">
						{groupLabel ?? t(lang, 'table.group')}
					</th>{/if}
				{#if sourced}<th scope="col" class="group-col">{t(lang, 'table.source')}</th>{/if}
				{#each table.columns as c, i (i)}
					<th
						scope="col"
						class:num={c.kind === 'number'}
						class:used={c.used}
						class:computed={c.computed || c.target}
						class:extra={c.extra || c.sub}
						class:from-table={c.table !== undefined}
						class:gone={c.dropped}
						class:defined={c.declared !== undefined}
						style:--tc={tableColour(c.table)}
					>
						{#if c.table !== undefined}<small class="qualifier">
								<span class="visually-hidden">
									{t(lang, 'table.from', { table: c.table })}:
								</span><span aria-hidden="true">{c.table}.</span>
							</small>{/if}
						{c.name}
						{#if c.extra}<small>{t(lang, 'table.sortKey')}</small>
						{:else if c.sub}<small>{t(lang, 'table.subquery')}</small>
						{:else if c.computed}<small>{t(lang, 'table.new')}</small>
						{:else if c.target}<small>{t(lang, 'table.target')}</small>
						{:else if c.used}<small>{t(lang, 'table.read')}</small>{/if}
						{#if c.declared}<small class="type">{c.declared}</small>{/if}
						{#each c.badges ?? [] as b (b)}<small class="badge">{b}</small>{/each}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each table.rows as row (row.id)}
				<tr
					class={row.state ?? ''}
					animate:flip={{ duration }}
					in:fade={{ duration: duration / 2 }}
				>
					{#if grouped}
						<td class="group-col" style:--gc={groupColour(row.group)}>
							{#if row.group !== undefined}<span class="group-badge">{row.group + 1}</span>{/if}
						</td>
					{/if}
					{#if sourced}
						<td
							class="group-col"
							style:--gc={groupColour(row.source === undefined ? undefined : row.source - 1)}
						>
							{#if row.source !== undefined}<span class="group-badge">{row.source}</span>{/if}
						</td>
					{/if}
					{#if verdicts}
						<td class="verdict-col">
							<span class="verdict v-{String(row.verdict)}">
								{row.verdict === null ? 'NULL' : row.verdict ? 'TRUE' : 'FALSE'}
							</span>
						</td>
					{/if}
					{#each row.cells as cell, i (i)}
						{@const col = table.columns[i]}
						{@const old = row.before?.[i]}
						{@const changed = row.before !== undefined && col.target && old !== cell}
						<td
							class:num={col.kind === 'number'}
							class:null={cell === null}
							class:used={col.used}
							class:computed={col.computed || col.target}
							class:extra={col.extra || col.sub}
							class:gone={col.dropped}
						>
							{#if changed}<del class="old">
									<span class="visually-hidden">{t(lang, 'table.was')}</span>
									{formatCell(old ?? null, col.decimals)}
								</del>
							{/if}{formatCell(cell, col.decimals)}
						</td>
					{/each}
					{#if row.upsert}
						{@const u = row.upsert}
						<td class="tag">
							{u.action === 'insert'
								? t(lang, 'table.upsertInsert')
								: t(
										lang,
										u.action === 'update'
											? 'table.upsertUpdate'
											: u.action === 'skip'
												? 'table.upsertSkip'
												: 'table.upsertKeep',
										{ key: u.key ?? '' }
									)}
						</td>
					{:else if row.state === 'duplicate' && row.duplicateOf !== undefined}
						{@const n = table.rows.findIndex((r) => r.id === row.duplicateOf) + 1}
						<td class="tag">{t(lang, 'table.duplicateOf', { n })}</td>
					{:else if row.state === 'padded'}
						<td class="tag">{t(lang, 'table.padded')}</td>
					{:else if row.state === 'lookup'}
						<td class="tag">{t(lang, 'table.lookup')}</td>
					{:else if row.state === 'added'}
						<td class="tag">{t(lang, 'table.added')}</td>
					{:else if row.state === 'changed'}
						<td class="tag">{t(lang, 'table.changed')}</td>
					{:else if row.state === 'dropped' && row.cascaded}
						<td class="tag">{t(lang, 'table.cascaded')}</td>
					{:else if row.state === 'dropped'}
						<td class="tag"><span class="visually-hidden">{t(lang, 'table.dropped')}</span></td>
					{/if}
				</tr>
			{:else}
				<tr><td class="empty" colspan={table.columns.length + 3}>{t(lang, 'table.empty')}</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.wrap {
		/* Positioned, so the visually hidden texts in the cells (absolute) are clipped here too and
		   don't widen the page. */
		position: relative;
		width: fit-content;
		max-width: 100%;
		overflow: auto;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
	}
	.wrap:focus-visible {
		outline: 2px solid var(--accent);
	}
	table {
		border-collapse: collapse;
		font: 0.86rem var(--mono);
	}
	th,
	td {
		padding: 0.28rem 0.65rem;
		text-align: left;
		white-space: nowrap;
		border-bottom: 1px solid var(--border);
	}
	th {
		position: sticky;
		top: 0;
		z-index: 1;
		background: var(--surface-2);
		vertical-align: bottom;
	}
	th small {
		display: block;
		font: 600 0.7rem var(--font);
		color: var(--ink-2);
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.null {
		color: var(--muted);
		font-style: italic;
	}
	th.used,
	td.used {
		background: color-mix(in srgb, var(--series-1) 14%, transparent);
	}
	th.used {
		background: color-mix(in srgb, var(--series-1) 22%, var(--surface-2));
	}
	th.computed,
	td.computed {
		background: color-mix(in srgb, var(--series-3) 16%, transparent);
	}
	th.computed {
		background: color-mix(in srgb, var(--series-3) 24%, var(--surface-2));
	}
	th.extra,
	td.extra {
		border-left: 2px dashed var(--border);
		color: var(--ink-2);
	}
	tr.kept td {
		background-image: linear-gradient(
			color-mix(in srgb, var(--series-1) 7%, transparent),
			color-mix(in srgb, var(--series-1) 7%, transparent)
		);
	}
	/* Muted colour rather than opacity: the text must keep AA contrast. */
	tr.dropped td:not(.verdict-col):not(.tag),
	tr.duplicate td:not(.tag) {
		color: var(--muted);
		text-decoration: line-through;
		text-decoration-color: var(--ink-2);
	}
	tr.lookup td:not(.tag):not(.group-col) {
		color: var(--ink-2);
		font-style: italic;
	}
	.tag {
		font: 0.78rem var(--font);
		color: var(--ink-2);
	}
	.verdict-col {
		position: sticky;
		left: 0;
		background: var(--surface);
	}
	th.verdict-col {
		z-index: 2;
		background: var(--surface-2);
	}
	.verdict {
		display: inline-block;
		min-width: 3.6rem;
		text-align: center;
		font: 700 0.75rem var(--mono);
		padding: 0.05rem 0.4rem;
		border-radius: 4px;
		border: 1px solid;
	}
	.v-true {
		color: var(--series-1-ink);
		border-color: color-mix(in srgb, var(--series-1) 60%, transparent);
		background: color-mix(in srgb, var(--series-1) 12%, transparent);
	}
	.v-false {
		color: var(--ink-2);
		border-color: var(--border);
	}
	.v-null {
		color: var(--series-2-ink);
		border-style: dashed;
		border-color: color-mix(in srgb, var(--series-2) 60%, transparent);
	}
	tr.added td:not(.tag),
	tr.changed td.computed {
		background-image: linear-gradient(
			color-mix(in srgb, var(--series-3) 14%, transparent),
			color-mix(in srgb, var(--series-3) 14%, transparent)
		);
	}
	tr.added td.computed,
	tr.changed td.computed {
		font-weight: 700;
	}
	th.defined {
		text-align: left;
		vertical-align: top;
	}
	th small.type {
		font: 0.72rem var(--mono);
		color: var(--ink-2);
	}
	th small.badge {
		display: block;
		width: fit-content;
		margin-top: 0.15rem;
		padding: 0 0.3rem;
		border: 1px solid var(--border);
		border-radius: 3px;
		font: 600 0.66rem var(--mono);
		color: var(--ink);
		white-space: nowrap;
	}
	th.gone,
	td.gone {
		color: var(--muted);
		text-decoration: line-through;
		text-decoration-color: var(--ink-2);
	}
	.old {
		color: var(--muted);
		font-weight: 400;
		text-decoration-color: var(--ink-2);
		margin-right: 0.35rem;
	}
	tr.padded td {
		background-image: linear-gradient(
			color-mix(in srgb, var(--series-2) 8%, transparent),
			color-mix(in srgb, var(--series-2) 8%, transparent)
		);
	}
	th.from-table {
		border-top: 3px solid var(--tc);
	}
	th small.qualifier {
		font: 0.72rem var(--mono);
		color: var(--ink-2);
	}
	.group-col {
		position: sticky;
		left: 0;
		background: var(--surface);
		box-shadow: inset 4px 0 0 var(--gc, transparent);
		text-align: center;
	}
	th.group-col {
		z-index: 2;
		background: var(--surface-2);
	}
	.group-badge {
		display: inline-block;
		min-width: 1.6rem;
		font: 700 0.75rem var(--mono);
		color: var(--ink);
		border-radius: 4px;
		background: color-mix(in srgb, var(--gc) 22%, transparent);
	}
	.empty {
		color: var(--muted);
		font-family: var(--font);
	}
</style>
