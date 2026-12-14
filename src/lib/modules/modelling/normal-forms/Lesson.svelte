<!--
	Before and after for each normal form: pick 1NF, 2NF or 3NF and see the table with the problem next to the
	tables that fix it. Static data (it mirrors the examples in the text); the column that causes the problem is
	marked.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';

	type Tbl = { name: string; columns: string[]; rows: (string | number)[][]; mark?: number };
	interface Form {
		before: Tbl;
		after: Tbl[];
		en: { problem: string; fix: string };
		de: { problem: string; fix: string };
	}

	const text = {
		en: {
			pick: 'Normal form',
			before: 'Before',
			after: 'After',
			problem: 'Problem',
			fix: 'Fix'
		},
		de: {
			pick: 'Normalform',
			before: 'Vorher',
			after: 'Nachher',
			problem: 'Problem',
			fix: 'Lösung'
		}
	};
	const s = $derived(text[currentLang()]);

	const forms: Record<'1' | '2' | '3', Form> = {
		'1': {
			before: {
				name: 'books_flat',
				columns: ['id', 'title', 'tags'],
				mark: 2,
				rows: [
					[1, 'The Silent Shore', 'cosy, classic'],
					[2, 'Numbers in the Rain', 'crime, not cosy']
				]
			},
			after: [
				{
					name: 'tags',
					columns: ['id', 'label'],
					rows: [
						[1, 'cosy'],
						[2, 'classic'],
						[3, 'crime'],
						[4, 'not cosy']
					]
				},
				{
					name: 'book_tags',
					columns: ['book_id', 'tag_id'],
					rows: [
						[1, 1],
						[1, 2],
						[2, 3],
						[2, 4]
					]
				}
			],
			en: {
				problem: 'The cell tags holds a list. You cannot count or search tags cleanly.',
				fix: 'One value per cell: tags get their own table, linked by a junction table.'
			},
			de: {
				problem:
					'Die Zelle tags enthält eine Liste. Tags lassen sich nicht sauber zählen oder suchen.',
				fix: 'Ein Wert pro Zelle: Tags bekommen eine eigene Tabelle, verbunden über eine Verknüpfungstabelle.'
			}
		},
		'2': {
			before: {
				name: 'order_lines',
				columns: ['order_id', 'book_id', 'quantity', 'book_title'],
				mark: 3,
				rows: [
					[1, 1, 1, 'The Silent Shore'],
					[6, 1, 1, 'The Silent Shore'],
					[10, 1, 1, 'The Silent Shore']
				]
			},
			after: [
				{
					name: 'order_lines',
					columns: ['order_id', 'book_id', 'quantity'],
					rows: [
						[1, 1, 1],
						[6, 1, 1],
						[10, 1, 1]
					]
				},
				{ name: 'books', columns: ['id', 'title'], rows: [[1, 'The Silent Shore']] }
			],
			en: {
				problem:
					'The key is (order_id, book_id), but book_title depends on book_id alone. The title is stored once per order line.',
				fix: 'Move the title to books, where book_id is the whole key.'
			},
			de: {
				problem:
					'Der Schlüssel ist (order_id, book_id), aber book_title hängt nur von book_id ab. Der Titel steht in jeder Bestellzeile.',
				fix: 'Der Titel gehört in books, wo book_id der ganze Schlüssel ist.'
			}
		},
		'3': {
			before: {
				name: 'customers',
				columns: ['id', 'name', 'city', 'country'],
				mark: 3,
				rows: [
					[1, 'Emma Schulz', 'Berlin', 'Germany'],
					[7, 'Hannah Klein', 'Berlin', 'Germany'],
					[2, 'Liam Turner', 'London', 'UK']
				]
			},
			after: [
				{
					name: 'customers',
					columns: ['id', 'name', 'city_id'],
					rows: [
						[1, 'Emma Schulz', 1],
						[7, 'Hannah Klein', 1],
						[2, 'Liam Turner', 4]
					]
				},
				{
					name: 'cities',
					columns: ['id', 'name', 'country'],
					rows: [
						[1, 'Berlin', 'Germany'],
						[4, 'London', 'UK']
					]
				}
			],
			en: {
				problem:
					'country depends on city, and city depends on the key. Berlin and Germany are repeated for every customer there.',
				fix: 'A cities table holds each city and its country once; the customer points to it.'
			},
			de: {
				problem:
					'country hängt von city ab, und city hängt vom Schlüssel ab. Berlin und Germany stehen bei jedem Kunden dort erneut.',
				fix: 'Eine Tabelle cities hält jede Stadt mit ihrem Land genau einmal; der Kunde verweist darauf.'
			}
		}
	};

	let which = $state<'1' | '2' | '3'>('1');
	const form = $derived(forms[which]);
	const words = $derived(form[currentLang()]);
</script>

<div class="panel lesson">
	<SegmentedControl
		label={s.pick}
		options={[
			{ value: '1', label: '1NF' },
			{ value: '2', label: '2NF' },
			{ value: '3', label: '3NF' }
		]}
		bind:value={which}
	/>
	<div class="grid">
		<section aria-label={s.before}>
			<h3>{s.before}</h3>
			{@render table(form.before, true)}
		</section>
		<section aria-label={s.after}>
			<h3>{s.after}</h3>
			{#each form.after as t (t.name)}
				{@render table(t, false)}
			{/each}
		</section>
	</div>
	<p class="say" aria-live="polite">
		<strong>{s.problem}:</strong>
		{words.problem}
	</p>
	<p class="say"><strong>{s.fix}:</strong> {words.fix}</p>
</div>

{#snippet table(t: Tbl, marked: boolean)}
	<div class="scroll">
		<table>
			<caption>{t.name}</caption>
			<thead>
				<tr>
					{#each t.columns as col, c (col)}
						<th scope="col" class:bad={marked && t.mark === c}>{col}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each t.rows as row, r (r)}
					<tr>
						{#each row as cell, c (c)}
							<td class:bad={marked && t.mark === c} class:num={typeof cell === 'number'}>
								{cell}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
		gap: 1rem 1.5rem;
		margin-top: 0.75rem;
	}
	h3 {
		margin: 0 0 0.4rem;
		font-size: 0.85rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--ink-2);
	}
	.scroll {
		overflow-x: auto;
		margin-bottom: 0.75rem;
	}
	table {
		border-collapse: collapse;
		font-family: var(--mono);
		font-size: 0.85rem;
	}
	caption {
		text-align: left;
		color: var(--ink-2);
		font-family: var(--font);
		padding-bottom: 0.3rem;
	}
	th,
	td {
		padding: 0.3rem 0.6rem;
		border: 1px solid var(--border);
		text-align: left;
		white-space: nowrap;
	}
	th {
		background: var(--surface-2);
	}
	td.num {
		text-align: right;
	}
	.bad {
		background: color-mix(in srgb, var(--accent) 18%, transparent);
	}
	.say {
		margin: 0.5rem 0 0;
	}
</style>
