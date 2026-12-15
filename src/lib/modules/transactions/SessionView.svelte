<!--
	What one session sees: a heading with its transaction state and one small table per probe query.
	A table that differs from what the other session sees is marked (`differs`).
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { formatCell } from '#lib/viz/format.ts';
	import type { Shown } from './sessions.ts';

	interface Props {
		title: string;
		/** A transaction is open in this session. */
		open: boolean;
		tables: { label: string; shown: Shown; differs: boolean }[];
		/** The session's statement is waiting or was refused, said under the heading. */
		note?: string;
	}
	let { title, open, tables, note }: Props = $props();

	const text = {
		en: { open: 'transaction open', idle: 'no transaction', none: 'no rows', differs: 'differs' },
		de: {
			open: 'Transaktion offen',
			idle: 'keine Transaktion',
			none: 'keine Zeilen',
			differs: 'anders'
		}
	};
	const s = $derived(text[currentLang()]);
</script>

<section class="session" class:open>
	<p class="title">
		<strong>{title}</strong> <span class="state">{open ? s.open : s.idle}</span>
	</p>
	{#if note}<p class="note">{note}</p>{/if}
	{#each tables as t (t.label)}
		<div class="probe" class:differs={t.differs}>
			<div class="label">
				{t.label}
				{#if t.differs}<span class="mark">{s.differs}</span>{/if}
			</div>
			{#if t.shown.rows.length}
				<table>
					<thead>
						<tr>
							{#each t.shown.columns as c, i (i)}<th>{c}</th>{/each}
						</tr>
					</thead>
					<tbody>
						{#each t.shown.rows as row, r (r)}
							<tr>
								{#each row as cell, i (i)}<td>{formatCell(cell)}</td>{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			{:else}
				<p class="none">{s.none}</p>
			{/if}
		</div>
	{/each}
</section>

<style>
	.session {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		min-width: 0;
	}
	.session.open {
		border-color: var(--series-3);
	}
	.title {
		margin: 0;
		font-size: 0.95rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: baseline;
	}
	.state {
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--ink-2);
	}
	.open .state {
		color: var(--ink);
		background: color-mix(in srgb, var(--series-3) 20%, transparent);
		padding: 0 0.4rem;
		border-radius: 999px;
	}
	.note {
		margin: 0;
		font-size: 0.85rem;
		padding: 0.25rem 0.5rem;
		border-left: 3px solid var(--critical);
		background: color-mix(in srgb, var(--critical) 8%, transparent);
	}
	.probe {
		border-radius: 6px;
		padding: 0.25rem 0.35rem;
		overflow-x: auto;
	}
	.probe.differs {
		background: color-mix(in srgb, var(--series-2) 16%, transparent);
	}
	.label {
		font: 0.78rem var(--mono);
		color: var(--ink-2);
		display: flex;
		gap: 0.4rem;
	}
	.mark {
		font: 600 0.72rem var(--font);
		color: var(--ink);
	}
	table {
		border-collapse: collapse;
		font: 0.82rem var(--mono);
	}
	th,
	td {
		text-align: left;
		padding: 0.05rem 0.6rem 0.05rem 0;
	}
	th {
		color: var(--ink-2);
		font-weight: 600;
	}
	.none {
		margin: 0;
		font: italic 0.82rem var(--font);
		color: var(--ink-2);
	}
</style>
