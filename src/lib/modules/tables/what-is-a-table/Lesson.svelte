<!--
	Phase 0 placeholder: the first rows of the `books` table. Pick "row" or "column" and hover/focus a cell to see
	which row or column it belongs to. Replaced by the TableView/StepPlayer version in Phase 2.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';

	const text = {
		en: {
			mode: 'Highlight',
			row: 'Row',
			column: 'Column',
			caption: 'The table books',
			hint: 'Hover over or tab to a cell.',
			rowSays: 'Row {n}: one book with all its details.',
			colSays: 'Column {name}: the same detail for every book.'
		},
		de: {
			mode: 'Hervorheben',
			row: 'Zeile',
			column: 'Spalte',
			caption: 'Die Tabelle books',
			hint: 'Fahre mit der Maus über eine Zelle oder springe mit Tab hinein.',
			rowSays: 'Zeile {n}: ein Buch mit allen seinen Angaben.',
			colSays: 'Spalte {name}: dieselbe Angabe für jedes Buch.'
		}
	};
	const s = $derived(text[currentLang()]);

	// The first rows of the real `books` table, so the SQL panel below shows the same data.
	const books = bookshop.find((t) => t.name === 'books')!;
	const keep = ['id', 'title', 'author_id', 'price'];
	const idx = keep.map((name) => books.columns.findIndex((c) => c.name === name));
	const columns = keep;
	const rows = books.rows.slice(0, 5).map((r) => idx.map((i) => r[i]));

	let mode = $state<'row' | 'column'>('row');
	let active = $state<{ r: number; c: number } | null>(null);

	const hit = (r: number, c: number) =>
		active !== null && (mode === 'row' ? active.r === r : active.c === c);
	const status = $derived(
		active === null
			? s.hint
			: mode === 'row'
				? s.rowSays.replace('{n}', String(active.r + 1))
				: s.colSays.replace('{name}', columns[active.c])
	);
</script>

<div class="panel lesson">
	<SegmentedControl
		label={s.mode}
		options={[
			{ value: 'row', label: s.row },
			{ value: 'column', label: s.column }
		]}
		bind:value={mode}
	/>
	<div class="scroll">
		<table>
			<caption>{s.caption}</caption>
			<thead>
				<tr>
					{#each columns as col, c (col)}
						<th scope="col" class:hit={mode === 'column' && active?.c === c}>{col}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each rows as row, r (r)}
					<tr>
						{#each row as cell, c (c)}
							<td
								tabindex="0"
								class:hit={hit(r, c)}
								class:num={typeof cell === 'number'}
								onpointerenter={() => (active = { r, c })}
								onfocus={() => (active = { r, c })}
								onpointerleave={() => (active = null)}
								onblur={() => (active = null)}
							>
								{columns[c] === 'price' ? (cell as number).toFixed(2) : cell}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="status" aria-live="polite">{status}</p>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
	}
	.scroll {
		overflow-x: auto;
		margin-top: 0.75rem;
	}
	table {
		border-collapse: collapse;
		font-family: var(--mono);
		font-size: 0.92rem;
	}
	caption {
		text-align: left;
		color: var(--ink-2);
		font-family: var(--font);
		padding-bottom: 0.4rem;
	}
	th,
	td {
		padding: 0.35rem 0.75rem;
		border: 1px solid var(--border);
		text-align: left;
	}
	th {
		background: var(--surface-2);
	}
	td.num {
		text-align: right;
	}
	.hit {
		background: color-mix(in srgb, var(--accent) 18%, transparent);
	}
	td:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.status {
		margin: 0.75rem 0 0;
		color: var(--ink-2);
	}
</style>
