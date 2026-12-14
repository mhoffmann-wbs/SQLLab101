<!--
	The bookshop schema as a diagram. Select a table to read its relationships: each foreign key is a
	"many to one" arrow, and order_items is the junction table between orders and books.
-->
<script lang="ts">
	import SchemaDiagram from '#lib/viz/SchemaDiagram.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';

	const text = {
		en: {
			diagram: 'The bookshop tables and their relationships. Select a table to read them.',
			hint: 'Select a table in the diagram.',
			fk: 'Each {from} row points to one {to} row. One {to} row can be pointed at by many {from} rows.',
			junction: '{name} is a junction table: its two foreign keys link {a} and {b} many-to-many.',
			none: 'No foreign key here: this table only gets pointed at.'
		},
		de: {
			diagram:
				'Die Tabellen des Buchladens und ihre Beziehungen. Wähle eine Tabelle, um sie zu lesen.',
			hint: 'Wähle eine Tabelle im Diagramm.',
			fk: 'Jede Zeile in {from} zeigt auf eine Zeile in {to}. Auf eine Zeile in {to} können viele Zeilen in {from} zeigen.',
			junction:
				'{name} ist eine Verknüpfungstabelle: Ihre zwei Fremdschlüssel verbinden {a} und {b} viele-zu-viele.',
			none: 'Hier gibt es keinen Fremdschlüssel: Auf diese Tabelle wird nur gezeigt.'
		}
	};
	const s = $derived(text[currentLang()]);

	let selected = $state<string | null>('order_items');

	const table = $derived(bookshop.find((t) => t.name === selected) ?? null);
	const links = $derived(
		table
			? table.columns
					.filter((c) => c.references)
					.map((c) => ({ col: c.name, to: c.references!.split('.')[0] }))
			: []
	);
	const isJunction = $derived(
		!!table &&
			links.length === 2 &&
			table.primaryKey.length === 2 &&
			table.primaryKey.every((k) => links.some((l) => l.col === k))
	);
</script>

<div class="panel lesson">
	<SchemaDiagram label={s.diagram} bind:selected />
	{#if table}
		<ul class="keys">
			{#if isJunction}
				<li>
					{s.junction
						.replace('{name}', table.name)
						.replace('{a}', links[0].to)
						.replace('{b}', links[1].to)}
				</li>
			{/if}
			{#each links as l (l.col)}
				<li>
					<code>{table.name}.{l.col}</code>:
					{s.fk.replaceAll('{from}', table.name).replaceAll('{to}', l.to)}
				</li>
			{:else}
				<li>{s.none}</li>
			{/each}
		</ul>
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
		margin: 0.75rem 0 0;
		padding-left: 1.2rem;
		color: var(--ink-2);
	}
	p.keys {
		padding-left: 0;
	}
	code {
		color: var(--ink);
		font-family: var(--mono);
	}
</style>
