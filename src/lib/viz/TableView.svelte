<!--
	One table of a query step (see sql/teach): rows keyed by their stable id, so filtering and sorting
	animate. Row states: kept / dropped (faded, struck through) / duplicate (faded, points to the first row).
	Column marks: used (read by SELECT), computed (new), extra (only a sort key).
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
	}
	let { table, caption, verdicts = false, duration = 400, maxHeight = '26rem' }: Props = $props();
	const lang = $derived(currentLang());
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable region must be focusable) -->
<div class="wrap" tabindex="0" role="group" aria-label={caption} style:max-height={maxHeight}>
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr>
				{#if verdicts}<th scope="col" class="verdict-col">{t(lang, 'table.verdict')}</th>{/if}
				{#each table.columns as c, i (i)}
					<th
						scope="col"
						class:num={c.kind === 'number'}
						class:used={c.used}
						class:computed={c.computed}
						class:extra={c.extra}
					>
						{c.name}
						{#if c.extra}<small>{t(lang, 'table.sortKey')}</small>
						{:else if c.computed}<small>{t(lang, 'table.new')}</small>
						{:else if c.used}<small>{t(lang, 'table.read')}</small>{/if}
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
					{#if verdicts}
						<td class="verdict-col">
							<span class="verdict v-{String(row.verdict)}">
								{row.verdict === null ? 'NULL' : row.verdict ? 'TRUE' : 'FALSE'}
							</span>
						</td>
					{/if}
					{#each row.cells as cell, i (i)}
						{@const col = table.columns[i]}
						<td
							class:num={col.kind === 'number'}
							class:null={cell === null}
							class:used={col.used}
							class:computed={col.computed}
							class:extra={col.extra}
						>
							{formatCell(cell, col.decimals)}
						</td>
					{/each}
					{#if row.state === 'duplicate' && row.duplicateOf !== undefined}
						{@const n = table.rows.findIndex((r) => r.id === row.duplicateOf) + 1}
						<td class="tag">{t(lang, 'table.duplicateOf', { n })}</td>
					{:else if row.state === 'dropped'}
						<td class="tag"><span class="visually-hidden">{t(lang, 'table.dropped')}</span></td>
					{/if}
				</tr>
			{:else}
				<tr><td class="empty" colspan={table.columns.length + 1}>{t(lang, 'table.empty')}</td></tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.wrap {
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
	tr.dropped td:not(.verdict-col),
	tr.duplicate td:not(.tag) {
		color: var(--muted);
		text-decoration: line-through;
		text-decoration-color: var(--ink-2);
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
	.empty {
		color: var(--muted);
		font-family: var(--font);
	}
</style>
