<!--
	Tile illustration, 5 phases: a table; two cells of the first row light up; a calculation (×) produces
	the first value of a new column; the other rows follow; the new column gets its name (the alias).
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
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
	<rect class="fill" x="24" y="12" width="108" height="14" rx="3" />
	{#each range(5) as r (r)}
		{#each range(3) as c (c)}
			<rect
				class="t cell"
				class:hot={c < 2 && (r === 0 ? p >= 1 && p < 3 : p >= 3)}
				style:transition-delay="{p >= 3 ? r * 70 : 0}ms"
				x={cx(24, c, 34)}
				y={ry(12, r)}
				width="34"
				height="14"
				rx="2"
			/>
		{/each}
	{/each}
	<text
		class="t label"
		x="150"
		y={ry(12, 0) + 11}
		text-anchor="middle"
		style:opacity={p >= 2 ? 1 : 0}
	>
		×
	</text>
	<g class="c3">
		<rect
			class="t fill ox"
			x="168"
			y="12"
			width="40"
			height="14"
			rx="3"
			style:opacity={p >= 4 ? 1 : 0}
			style:transform={p >= 4 ? 'none' : 'scaleX(0.1)'}
		/>
		{#each range(5) as r (r)}
			{@const on = r === 0 ? p >= 2 : p >= 3}
			<rect
				class="t cell oc"
				class:ok={p >= 4}
				x="168"
				y={ry(12, r)}
				width="40"
				height="14"
				rx="2"
				style:opacity={on ? 1 : 0}
				style:transform={on ? 'none' : 'scale(0.4)'}
				style:transition-delay="{r > 0 ? r * 70 : 0}ms"
			/>
		{/each}
	</g>
</svg>
