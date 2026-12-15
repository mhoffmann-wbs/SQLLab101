<!--
	Tile illustration, 5 phases: an empty table with its header; the rows drop in; one row lights up;
	one column lights up; the cell where they cross is the single value you asked for (see art.css).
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
	{#each range(5) as c (c)}
		<rect
			class="t fill"
			class:c2={c === 2 && p >= 3}
			x={cx(30, c, 34)}
			y="12"
			width="34"
			height="14"
			rx="3"
		/>
	{/each}
	{#each range(5) as r (r)}
		<g
			class="t"
			style:opacity={p >= 1 ? 1 : 0}
			style:transform={tr(0, p >= 1 ? 0 : -8)}
			style:transition-delay="{r * 70}ms"
		>
			{#each range(5) as c (c)}
				{@const cross = r === 1 && c === 2}
				<rect
					class="t cell oc"
					class:hot={(r === 1 && p >= 2) || (c === 2 && p >= 3)}
					class:ok={cross && p >= 4}
					style:transform={cross && p >= 4 ? 'scale(1.12)' : 'none'}
					x={cx(30, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
</svg>
