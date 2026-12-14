<!--
	Module-local truth table for AND, OR and NOT. Pick TRUE or FALSE for A and B; the matching row of the
	table lights up. NULL is left out on purpose (chapter 4).
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';

	const text = {
		en: {
			a: 'Condition A',
			b: 'Condition B',
			caption: 'Truth table',
			notA: 'NOT A',
			hint: 'NULL is a third possible answer. It gets its own chapter.',
			says: 'With A = {a} and B = {b}: A AND B is {and}, A OR B is {or}, NOT A is {not}.',
			T: 'TRUE',
			F: 'FALSE'
		},
		de: {
			a: 'Bedingung A',
			b: 'Bedingung B',
			caption: 'Wahrheitstabelle',
			notA: 'NOT A',
			hint: 'NULL ist eine dritte mögliche Antwort. Dafür gibt es ein eigenes Kapitel.',
			says: 'Bei A = {a} und B = {b}: A AND B ist {and}, A OR B ist {or}, NOT A ist {not}.',
			T: 'TRUE',
			F: 'FALSE'
		}
	};
	const s = $derived(text[currentLang()]);

	let a = $state<'T' | 'F'>('T');
	let b = $state<'T' | 'F'>('F');

	const combos: ['T' | 'F', 'T' | 'F'][] = [
		['T', 'T'],
		['T', 'F'],
		['F', 'T'],
		['F', 'F']
	];
	const and = (x: string, y: string) => (x === 'T' && y === 'T' ? 'T' : 'F');
	const or = (x: string, y: string) => (x === 'T' || y === 'T' ? 'T' : 'F');
	const not = (x: string) => (x === 'T' ? 'F' : 'T');
	const word = (v: string) => (v === 'T' ? s.T : s.F);
	const options = $derived([
		{ value: 'T' as const, label: s.T },
		{ value: 'F' as const, label: s.F }
	]);
	const status = $derived(
		s.says
			.replace('{a}', word(a))
			.replace('{b}', word(b))
			.replace('{and}', word(and(a, b)))
			.replace('{or}', word(or(a, b)))
			.replace('{not}', word(not(a)))
	);
</script>

<div class="panel lesson">
	<div class="controls">
		<span class="ctl">{s.a} <SegmentedControl label={s.a} {options} bind:value={a} /></span>
		<span class="ctl">{s.b} <SegmentedControl label={s.b} {options} bind:value={b} /></span>
	</div>
	<div class="scroll">
		<table>
			<caption>{s.caption}</caption>
			<thead>
				<tr>
					<th scope="col">A</th>
					<th scope="col">B</th>
					<th scope="col">A AND B</th>
					<th scope="col">A OR B</th>
					<th scope="col">{s.notA}</th>
				</tr>
			</thead>
			<tbody>
				{#each combos as [x, y] (x + y)}
					<tr class:hit={x === a && y === b}>
						<td>{word(x)}</td>
						<td>{word(y)}</td>
						<td class:yes={and(x, y) === 'T'}>{word(and(x, y))}</td>
						<td class:yes={or(x, y) === 'T'}>{word(or(x, y))}</td>
						<td class:yes={not(x) === 'T'}>{word(not(x))}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="status" aria-live="polite">{status}</p>
	<p class="hint">{s.hint}</p>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
	}
	.ctl {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--ink-2);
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
	.yes {
		font-weight: 600;
	}
	tr.hit td {
		background: color-mix(in srgb, var(--accent) 18%, transparent);
	}
	.status {
		margin: 0.75rem 0 0;
	}
	.hint {
		margin: 0.25rem 0 0;
		color: var(--ink-2);
		font-size: 0.9rem;
	}
</style>
