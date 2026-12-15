<!--
	Tile illustration, a story in 5 phases (ArtPhases): a column of texts is read row by row (orange
	sweep), a function box appears, the shortened results grow out of it one after the other, and the
	part that was cut off each original is marked red. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	// Widths of the original texts and of the shortened results.
	const rows = [
		{ from: 72, to: 36 },
		{ from: 54, to: 30 },
		{ from: 84, to: 42 },
		{ from: 62, to: 24 },
		{ from: 76, to: 36 }
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="14" y="12" width="96" height="14" rx="3" />
	{#each range(5) as i (i)}
		{@const r = rows[i]}
		<rect
			class="t cell"
			class:hot={p === 1}
			x="14"
			y={ry(12, i)}
			width={r.from}
			height="14"
			rx="2"
			style:transition-delay="{p === 1 ? i * 110 : 0}ms"
		/>
		<rect
			class="t no ox"
			x={14 + r.to}
			y={ry(12, i)}
			width={r.from - r.to}
			height="14"
			rx="2"
			style:opacity={p >= 4 ? 1 : 0}
			style:transition-delay="{p === 4 ? i * 70 : 0}ms"
		/>
	{/each}
	<g class="t oc" style:opacity={p >= 2 ? 1 : 0} style:transform={p >= 2 ? 'none' : 'scale(0.5)'}>
		<path class="axis" d="M112,60H120M148,60H156" />
		<rect
			class="t ink"
			class:lit={p === 2 || p === 3}
			x="120"
			y="42"
			width="28"
			height="36"
			rx="7"
		/>
		<text class="label" x="134" y="65" text-anchor="middle">f</text>
	</g>
	<g class="c3">
		<rect
			class="t fill"
			x="158"
			y="12"
			width="68"
			height="14"
			rx="3"
			style:opacity={p >= 3 ? 1 : 0}
		/>
		{#each range(5) as i (i)}
			<rect
				class="t ok ox"
				x="158"
				y={ry(12, i)}
				width={rows[i].to}
				height="14"
				rx="2"
				style:transform={p >= 3 ? 'none' : 'scaleX(0)'}
				style:opacity={p >= 3 ? 1 : 0}
				style:transition-delay="{p === 3 ? i * 100 : 0}ms"
			/>
		{/each}
	</g>
</svg>
