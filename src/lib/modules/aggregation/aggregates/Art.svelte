<!--
	Tile illustration, a story in 5 phases (ArtPhases): a column of values is read (orange sweep) and
	COUNT drops five dots into the result column; SUM stacks all values into one long bar, AVG a fifth of
	it, then the shortest value (MIN) and the longest (MAX) are picked out in green. At rest: the finished
	picture.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	const vals = [10, 28, 18, 38, 24];
	const MIN = 0;
	const MAX = 3;
	const sum = vals.reduce((a, b) => a + b, 0);
	// result slot r: COUNT dots, SUM, AVG, MIN, MAX; the bar widths and the phase each appears in
	const bars = [
		{ r: 1, w: sum, from: 2 },
		{ r: 2, w: sum / vals.length, from: 3 },
		{ r: 3, w: vals[MIN], from: 4 },
		{ r: 4, w: vals[MAX], from: 4 }
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="20" y="12" width="44" height="14" rx="3" />
	{#each range(5) as r (r)}
		<rect
			class="t cell"
			class:hot={p === 1 || p === 2}
			class:ok={p >= 4 && (r === MIN || r === MAX)}
			x="20"
			y={ry(12, r)}
			width={vals[r]}
			height="14"
			rx="2"
			style:transition-delay="{p === 1 ? r * 110 : 0}ms"
		/>
	{/each}
	<path class="guide" d="M100,14V111" />
	<g class="c3">
		<rect class="fill" x="112" y="12" width="118" height="14" rx="3" />
		{#each range(5) as i (i)}
			<circle
				class="t dot oc"
				cx={120 + i * 10}
				cy={ry(12, 0) + 7}
				r="3.5"
				style:opacity={p >= 1 ? 1 : 0}
				style:transform={p >= 1 ? 'none' : 'scale(0)'}
				style:transition-delay="{p === 1 ? 300 + i * 90 : 0}ms"
			/>
		{/each}
		{#each bars as b (b.r)}
			<rect
				class="t ok ox"
				x="112"
				y={ry(12, b.r)}
				width={b.w}
				height="14"
				rx="2"
				style:transform={p >= b.from ? 'none' : 'scaleX(0)'}
				style:opacity={p >= b.from ? 1 : 0}
			/>
		{/each}
	</g>
</svg>
