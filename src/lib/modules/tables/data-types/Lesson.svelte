<!--
	The CREATE TABLE statement of a bookshop table in the selected dialect (the global dialect switch),
	with the type of every column listed next to it.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';
	import { createTable } from '#lib/sql/dataset/render.ts';

	const text = {
		en: {
			pick: 'Table',
			ddl: 'CREATE TABLE statement for {name} in {dialect}',
			note: 'Switch the dialect at the top of the page: the type names change, the idea stays the same.'
		},
		de: {
			pick: 'Tabelle',
			ddl: 'CREATE-TABLE-Anweisung für {name} in {dialect}',
			note: 'Wechsle oben auf der Seite den Dialekt: Die Typnamen ändern sich, die Idee bleibt gleich.'
		}
	};
	const s = $derived(text[currentLang()]);
	const NAMES = { postgres: 'PostgreSQL', sqlite: 'SQLite', mysql: 'MySQL' } as const;

	const choices = ['books', 'customers', 'orders'];
	let name = $state('books');
	const table = $derived(bookshop.find((t) => t.name === name)!);
	const sql = $derived(createTable(table, dialect.current));
</script>

<div class="panel lesson">
	<SegmentedControl
		label={s.pick}
		options={choices.map((c) => ({ value: c, label: c }))}
		bind:value={name}
	/>
	<pre aria-label={s.ddl.replace('{name}', name).replace('{dialect}', NAMES[dialect.current])}><code
			>{sql}</code
		></pre>
	<p class="note">{s.note}</p>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
	}
	pre {
		margin: 0.75rem 0;
		padding: 0.75rem 1rem;
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		overflow-x: auto;
		font-family: var(--mono);
		font-size: 0.9rem;
	}
	.note {
		margin: 0;
		color: var(--ink-2);
	}
</style>
