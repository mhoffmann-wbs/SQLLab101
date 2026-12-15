<!--
	Tick columns of `books` and watch the query and the steps update. The order you tick them in is the
	order in the SELECT list, and with it the order of the result columns.
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import examples from './examples.ts';

	const text = {
		en: {
			legend: 'Pick columns of books (the order you tick them is the order in the result)',
			all: 'All columns (*)',
			none: 'Nothing ticked, so the query uses * and shows every column.'
		},
		de: {
			legend:
				'Wähle Spalten von books (in der Reihenfolge, in der du sie anklickst, stehen sie im Ergebnis)',
			all: 'Alle Spalten (*)',
			none: 'Nichts angehakt, also nimmt die Abfrage * und zeigt alle Spalten.'
		}
	};
	const s = $derived(text[currentLang()]);

	const columns = bookshop.find((t) => t.name === 'books')!.columns.map((c) => c.name);
	// Start from the example query: its column list is the initial selection.
	let picked = $state(
		examples.picked
			.replace(/^SELECT\s+/i, '')
			.replace(/\s+FROM\s+books$/i, '')
			.split(/\s*,\s*/)
	);
	const query = $derived(`SELECT ${picked.length ? picked.join(', ') : '*'} FROM books`);

	function toggle(name: string) {
		picked = picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name];
	}
</script>

<div class="panel picker">
	<fieldset>
		<legend>{s.legend}</legend>
		<div class="boxes">
			{#each columns as name (name)}
				<label class:on={picked.includes(name)}>
					<input type="checkbox" checked={picked.includes(name)} onchange={() => toggle(name)} />
					<code>{name}</code>
				</label>
			{/each}
			<button type="button" class="all" onclick={() => (picked = [])}>{s.all}</button>
		</div>
	</fieldset>
	{#if picked.length === 0}<p class="hint">{s.none}</p>{/if}
	{#key query}
		<StepPlayer sql={query} editable={false} start="select" />
	{/key}
</div>

<style>
	.picker {
		display: grid;
		/* minmax(0, …): a wide step table scrolls inside its player instead of widening the grid. */
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		margin: 1.5rem 0;
	}
	fieldset {
		border: none;
		padding: 0;
		margin: 0;
	}
	legend {
		font-size: 0.85rem;
		color: var(--ink-2);
		margin-bottom: 0.4rem;
		padding: 0;
	}
	.boxes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	label,
	.all {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		background: var(--surface-2);
		color: var(--ink-2);
		font-size: 0.8rem;
		cursor: pointer;
		border: none;
		font-family: inherit;
	}
	label.on {
		background: color-mix(in srgb, var(--accent) 18%, var(--surface));
		color: var(--ink);
	}
	label:has(input:focus-visible),
	.all:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
	label code {
		padding: 0;
		background: none;
		box-shadow: none;
	}
	input {
		margin: 0;
		accent-color: var(--accent);
	}
	.hint {
		margin: 0;
		font-size: 0.85rem;
		color: var(--ink-2);
	}
</style>
