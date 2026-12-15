<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): an empty slot opens below the table,
	two of the three values drop in, and the column that was left out stays an empty, dashed NULL.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	// cells that get a value, and the phase in which they arrive
	const ARRIVES = [2, 3];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="50" y="12" width="126" height="14" rx="3" />
	{#each range(4) as r (r)}
		{#each range(3) as c (c)}
			<rect class="cell" x={cx(50, c, 40)} y={ry(12, r)} width="40" height="14" rx="2" />
		{/each}
	{/each}
	{#each range(3) as c (c)}
		<rect
			class="t null"
			class:found={c === 2 && p >= 4}
			style:opacity={p >= 1 && !(c < 2 && p >= ARRIVES[c]) ? 1 : 0}
			x={cx(50, c, 40)}
			y={ry(12, 4)}
			width="40"
			height="14"
			rx="2"
		/>
		{#if c < 2}
			<rect
				class="t ok"
				x={cx(50, c, 40)}
				y={ry(12, 4)}
				width="40"
				height="14"
				rx="2"
				style:opacity={p >= ARRIVES[c] ? 1 : 0}
				style:transform="translate(0px, {p >= ARRIVES[c] ? 0 : -14}px)"
			/>
		{/if}
	{/each}
</svg>

<style>
	.null.found {
		stroke: var(--series-4);
		stroke-width: 2.2;
		stroke-dasharray: none;
	}
</style>
