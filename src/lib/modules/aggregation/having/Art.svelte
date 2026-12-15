<!--
	Tile illustration, a story in 5 phases (ArtPhases): four groups appear as bars (their aggregate),
	a threshold line is drawn across them (HAVING), the bars below it turn red, and finally the failed
	groups fade out while the passing ones turn green. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	const heights = [60, 30, 72, 18];
	const THRESHOLD = 44;
	const pass = heights.map((h) => h >= THRESHOLD);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<path class="axis" d="M30,100H210" />
	{#each range(4) as i (i)}
		{@const x = 44 + i * 44}
		<rect
			class="t ghost"
			style:opacity={p >= 1 ? 0 : 1}
			{x}
			y={100 - heights[i]}
			width="28"
			height={heights[i]}
			rx="3"
		/>
		<rect
			class="t fill"
			class:no={p >= 3 && !pass[i]}
			class:ok={p >= 4 && pass[i]}
			{x}
			y={100 - heights[i]}
			width="28"
			height={heights[i]}
			rx="3"
			style:transform-origin="50% 100%"
			style:transform={p >= 1 ? 'none' : 'scaleY(0.04)'}
			style:opacity={p >= 4 && !pass[i] ? 0.12 : p >= 1 ? 1 : 0}
			style:transition-delay="{p === 1 ? i * 90 : 0}ms"
		/>
	{/each}
	<path
		class="t line c2 wire"
		d="M30,{100 - THRESHOLD}H210"
		pathLength="1"
		style:stroke-dashoffset={p >= 2 ? 0 : 1}
	/>
</svg>
