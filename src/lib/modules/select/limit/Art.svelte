<!--
	Tile illustration, 5 phases: a table of five rows; the first three are counted off one by one;
	then a dashed cut falls below the third and the rest drops away; a bracket marks the three that stay.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="24" y="12" width="145" height="14" rx="3" />
	{#each range(5) as r (r)}
		{@const cut = r >= 3 && p >= 4}
		<g
			class="t"
			style:opacity={cut ? 0.12 : 1}
			style:transform={tr(0, cut ? 6 : 0)}
			style:transition-delay="{cut ? (r - 3) * 90 : 0}ms"
		>
			{#each range(4) as c (c)}
				<rect
					class="t cell"
					class:ok={r < 3 && p > r}
					x={cx(24, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
	<path class="t guide" d="M18,78.5H175" style:opacity={p >= 4 ? 1 : 0} />
	<path
		class="t line c3 wire"
		d="M182,31V75"
		pathLength="1"
		style:stroke-dashoffset={p >= 4 ? 0 : 1}
	/>
	<text
		class="t label"
		x="190"
		y="57"
		style:opacity={p >= 4 ? 1 : 0}
		style:transition-delay="300ms"
	>
		3
	</text>
</svg>
