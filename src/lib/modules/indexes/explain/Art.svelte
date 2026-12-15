<!-- Tile illustration (phases): a query plan as indented lines that appear top to bottom; the full scan at the end
	turns red, an index appears on the right, and the scan line shrinks to a short green index lookup. -->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	// [indent, width, phase in which the line appears]
	const LINES: [number, number, number][] = [
		[0, 150, 1],
		[22, 120, 2],
		[44, 96, 2],
		[22, 110, 3],
		[44, 100, 3]
	];
	const SCAN = 4;
	const y = (i: number) => 14 + i * 19;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each LINES as [x, w, at], i (i)}
		{@const shown = p >= at}
		{#if x > 0}
			<path class="t axis" d="M{36 + x - 14},{y(i) + 6}h10" style:opacity={shown ? 1 : 0} />
		{/if}
		<rect
			class="t soft ox"
			class:no={i === SCAN && p >= 4 && p < 5}
			class:ok={i === SCAN && p >= 5}
			x={36 + x}
			y={y(i)}
			width={w}
			height="12"
			rx="3"
			style:opacity={shown ? 1 : 0}
			style:transform={!shown ? 'scaleX(0.1)' : i === SCAN && p >= 5 ? 'scaleX(0.4)' : 'none'}
			style:transition-delay="{shown && p === at ? (i % 2) * 120 : 0}ms"
		/>
	{/each}
	<g class="c2">
		{#each range(3) as r (r)}
			<rect
				class="t fill ox"
				x="198"
				y={78 + r * 9}
				width={[28, 20, 24][r]}
				height="6"
				rx="2"
				style:opacity={p >= 5 ? 1 : 0}
				style:transform={p >= 5 ? 'none' : 'scaleX(0.1)'}
				style:transition-delay="{p >= 5 ? r * 70 : 0}ms"
			/>
		{/each}
	</g>
	<path
		class="t line c3 wire"
		style="stroke-width: 1.5"
		d="M124,{y(SCAN) + 6}H194"
		pathLength="1"
		style:stroke-dashoffset={p >= 5 ? 0 : 1}
		style:transition-delay="{p >= 5 ? 350 : 0}ms"
	/>
</svg>
