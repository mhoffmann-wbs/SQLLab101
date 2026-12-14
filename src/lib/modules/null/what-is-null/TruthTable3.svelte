<!--
	Module-local truth table for AND, OR and NOT with three answers: TRUE, FALSE and NULL (unknown).
	Pick a value for A and B; the matching row lights up. The chapter 3 version (filtering/and-or-not)
	leaves NULL out.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';

	type V = 'T' | 'F' | 'N';

	const text = {
		en: {
			a: 'Condition A',
			b: 'Condition B',
			caption: 'Truth table with NULL',
			says: 'With A = {a} and B = {b}: A AND B is {and}, A OR B is {or}, NOT A is {not}.',
			hint: 'Read NULL as "could be TRUE, could be FALSE". If the answer is the same either way, SQL gives it; otherwise the result is NULL.'
		},
		de: {
			a: 'Bedingung A',
			b: 'Bedingung B',
			caption: 'Wahrheitstabelle mit NULL',
			says: 'Bei A = {a} und B = {b}: A AND B ist {and}, A OR B ist {or}, NOT A ist {not}.',
			hint: 'Lies NULL als „könnte TRUE sein, könnte FALSE sein“. Ist die Antwort in beiden Fällen gleich, liefert SQL sie, sonst ist das Ergebnis NULL.'
		}
	};
	const s = $derived(text[currentLang()]);

	let a = $state<V>('N');
	let b = $state<V>('T');

	const values: V[] = ['T', 'F', 'N'];
	const combos = values.flatMap((x) => values.map((y) => [x, y] as [V, V]));
	const and = (x: V, y: V): V =>
		x === 'F' || y === 'F' ? 'F' : x === 'N' || y === 'N' ? 'N' : 'T';
	const or = (x: V, y: V): V => (x === 'T' || y === 'T' ? 'T' : x === 'N' || y === 'N' ? 'N' : 'F');
	const not = (x: V): V => (x === 'N' ? 'N' : x === 'T' ? 'F' : 'T');
	const word = (v: V) => (v === 'T' ? 'TRUE' : v === 'F' ? 'FALSE' : 'NULL');
	const options = values.map((v) => ({ value: v, label: word(v) }));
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
					<th scope="col">NOT A</th>
				</tr>
			</thead>
			<tbody>
				{#each combos as [x, y] (x + y)}
					<tr class:hit={x === a && y === b}>
						<td class:unknown={x === 'N'}>{word(x)}</td>
						<td class:unknown={y === 'N'}>{word(y)}</td>
						<td class:unknown={and(x, y) === 'N'}>{word(and(x, y))}</td>
						<td class:unknown={or(x, y) === 'N'}>{word(or(x, y))}</td>
						<td class:unknown={not(x) === 'N'}>{word(not(x))}</td>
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
	.unknown {
		color: var(--ink-2);
		font-style: italic;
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
