<!--
	Tile illustration, 5 phases: a table of four columns; the second column is picked; the fourth too;
	the other two fade out; the two picks close ranks into a narrow result.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const SHIFT = [0, 0, 0, -37];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(4) as c (c)}
		{@const picked = (c === 1 && p >= 1) || (c === 3 && p >= 2)}
		{@const odd = c % 2 === 0}
		<g class="t" style:opacity={p >= 3 && odd ? 0 : 1} style:transform={tr(p >= 4 ? SHIFT[c] : 0)}>
			<rect
				class="t fill"
				class:c2={picked}
				x={cx(50, c, 34)}
				y="12"
				width="34"
				height="14"
				rx="3"
			/>
			{#each range(5) as r (r)}
				<rect
					class="t cell"
					class:hot={picked}
					style:transition-delay="{r * 50}ms"
					x={cx(50, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
</svg>
