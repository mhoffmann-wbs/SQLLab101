<!--
	The entries of an index on orders (status, ordered_on), in the order the index keeps them: by status,
	and within a status by date. Pick a query: the entries it needs light up. A condition on the first
	column finds one unbroken run; a condition only on the second column is scattered over every status.
	The entries come from the bookshop data.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';

	type Choice = 'pending' | 'shippedJune' | 'june';
	const text = {
		en: {
			pick: 'Query',
			label: 'The entries of the index orders_status_date_idx, in index order.',
			run: (n: number) =>
				`One unbroken run of ${n} entries: the lookup jumps to the first and reads on until the last. They are already sorted by date, so ORDER BY ordered_on needs no sorting.`,
			scattered: (n: number, parts: number) =>
				`${n} entries in ${parts} separate places, one per status. The index is sorted by status first, so there is no single place to jump to.`
		},
		de: {
			pick: 'Abfrage',
			label: 'Die Einträge des Index orders_status_date_idx, in der Reihenfolge des Index.',
			run: (n: number) =>
				`Ein zusammenhängender Block aus ${n} Einträgen: Die Suche springt zum ersten und liest bis zum letzten weiter. Sie sind schon nach Datum sortiert, ORDER BY ordered_on muss also nichts mehr sortieren.`,
			scattered: (n: number, parts: number) =>
				`${n} Einträge an ${parts} getrennten Stellen, eine pro Status. Der Index ist zuerst nach Status sortiert, es gibt also keine einzelne Stelle, zu der man springen könnte.`
		}
	};
	const s = $derived(text[currentLang()]);

	const queries: Record<Choice, { sql: string; test: (status: string, date: string) => boolean }> =
		{
			pending: {
				sql: "WHERE status = 'pending' ORDER BY ordered_on",
				test: (st) => st === 'pending'
			},
			shippedJune: {
				sql: "WHERE status = 'shipped' AND ordered_on >= '2024-06-01'",
				test: (st, d) => st === 'shipped' && d >= '2024-06-01'
			},
			june: {
				sql: "WHERE ordered_on >= '2024-06-01'",
				test: (_st, d) => d >= '2024-06-01'
			}
		};
	let choice = $state<Choice>('pending');

	const orders = bookshop.find((t) => t.name === 'orders')!;
	const entries = orders.rows
		.map((r) => ({ id: r[0] as number, date: r[2] as string, status: r[3] as string }))
		.sort(
			(a, b) => a.status.localeCompare(b.status) || a.date.localeCompare(b.date) || a.id - b.id
		);

	const hit = $derived(entries.map((e) => queries[choice].test(e.status, e.date)));
	const count = $derived(hit.filter(Boolean).length);
	/** Number of separate runs of matching entries. */
	const runs = $derived(hit.filter((h, i) => h && !hit[i - 1]).length);
</script>

<div class="panel lesson">
	<SegmentedControl
		label={s.pick}
		options={(Object.keys(queries) as Choice[]).map((k) => ({ value: k, label: queries[k].sql }))}
		bind:value={choice}
	/>
	<ol class="entries" aria-label={s.label}>
		{#each entries as e, i (e.id)}
			<li class:hit={hit[i]} class:first={i === 0 || entries[i - 1].status !== e.status}>
				<span class="status">{e.status}</span>
				<span class="date">{e.date}</span>
				<span class="id">→ id {e.id}</span>
			</li>
		{/each}
	</ol>
	<p class="say" aria-live="polite">{runs === 1 ? s.run(count) : s.scattered(count, runs)}</p>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	/* The options are whole WHERE clauses: on a narrow screen one wraps inside its button. */
	.lesson :global(.seg) {
		border-radius: 10px;
	}
	.lesson :global(.seg span) {
		font-family: var(--mono);
		font-size: 0.8rem;
		white-space: normal;
		border-radius: 8px;
	}
	.entries {
		list-style: none;
		margin: 0;
		padding: 0;
		/* One column: the index order reads top to bottom. */
		display: grid;
		gap: 0.15rem;
	}
	li {
		display: flex;
		gap: 0.6rem;
		font: 0.85rem var(--mono);
		padding: 0.1rem 0.4rem;
		border-radius: 4px;
	}
	li.first {
		box-shadow: inset 0 2px 0 var(--border);
	}
	li.hit {
		background: color-mix(in srgb, var(--series-2) 22%, transparent);
		font-weight: 700;
	}
	.status {
		min-width: 5.5rem;
	}
	.id {
		color: var(--ink-2);
	}
	.say {
		margin: 0;
		hyphens: manual; /* the text names ordered_on, which must not be split */
	}
</style>
