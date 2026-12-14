<!--
	The bookshop schema as a diagram. Select a table (default: books) to see its real rows below.
	Arrows run from each foreign key to the primary key it points to.
-->
<script lang="ts">
	import SchemaDiagram from '#lib/viz/SchemaDiagram.svelte';
	import TableView from '#lib/viz/TableView.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { bookshop, type ColType } from '#lib/sql/dataset/index.ts';
	import type { StepTable } from '#lib/sql/teach/index.ts';

	const text = {
		en: {
			diagram: 'The tables of the bookshop database and how they point to each other',
			caption: 'Rows of the table {name}',
			hint: 'Select a table in the diagram to see its rows.',
			keys: 'Primary key: {pk}.',
			fks: 'Foreign keys: {fks}.',
			noFks: 'It has no foreign keys.'
		},
		de: {
			diagram: 'Die Tabellen der Buchladen-Datenbank und wie sie aufeinander zeigen',
			caption: 'Zeilen der Tabelle {name}',
			hint: 'Wähle im Diagramm eine Tabelle, um ihre Zeilen zu sehen.',
			keys: 'Primärschlüssel: {pk}.',
			fks: 'Fremdschlüssel: {fks}.',
			noFks: 'Sie hat keine Fremdschlüssel.'
		}
	};
	const s = $derived(text[currentLang()]);

	const KIND = {
		int: 'number',
		decimal: 'number',
		text: 'text',
		date: 'date',
		bool: 'bool'
	} as const;
	const kindOf = (t: ColType) => KIND[t];

	let selected = $state<string | null>('books');

	const table = $derived(bookshop.find((t) => t.name === selected) ?? null);
	const view = $derived.by((): StepTable | null => {
		if (!table) return null;
		return {
			columns: table.columns.map((c) => ({
				name: c.name,
				kind: kindOf(c.type),
				decimals: c.type === 'decimal' && dialect.current !== 'sqlite' ? 2 : undefined
			})),
			rows: table.rows.map((cells, id) => ({ id, cells }))
		};
	});
	const fks = $derived(
		table ? table.columns.filter((c) => c.references).map((c) => `${c.name} → ${c.references}`) : []
	);
</script>

<div class="panel lesson">
	<SchemaDiagram label={s.diagram} bind:selected />
	{#if table && view}
		<p class="keys">
			<strong>{table.name}</strong>: {table.description[currentLang()]}
			{s.keys.replace('{pk}', table.primaryKey.join(', '))}
			{fks.length ? s.fks.replace('{fks}', fks.join(', ')) : s.noFks}
		</p>
		<TableView table={view} caption={s.caption.replace('{name}', table.name)} maxHeight="18rem" />
	{:else}
		<p class="keys">{s.hint}</p>
	{/if}
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
	}
	.keys {
		margin: 0.75rem 0;
		color: var(--ink-2);
	}
	.keys strong {
		color: var(--ink);
		font-family: var(--mono);
	}
</style>
