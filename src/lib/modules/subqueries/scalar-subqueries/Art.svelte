<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): a column of values is read, the
	inner query folds it into one value in a box, the box hands the value on, and the outer query keeps
	only the rows that pass.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const KEEP = [false, true, false, true];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="c2">
		<rect class="fill" x="14" y="12" width="44" height="14" rx="3" />
		{#each range(4) as r (r)}
			<rect
				class="t cell"
				class:hot={p >= 1 && p < 3}
				style:transition-delay="{r * 60}ms"
				style:opacity={p >= 3 ? 0.5 : 1}
				x="14"
				y={ry(12, r)}
				width="44"
				height="14"
				rx="2"
			/>
		{/each}
	</g>
	<path
		class="t line c2 wire"
		d="M62,60H100"
		pathLength="1"
		style:stroke-dashoffset={p >= 2 ? 0 : 1}
	/>
	<g class="t c2 oc" style:opacity={p >= 2 ? 1 : 0} style:transform="scale({p >= 2 ? 1 : 0.4})">
		<rect class="soft" x="104" y="44" width="40" height="32" rx="5" />
		<rect class="line" x="104" y="44" width="40" height="32" rx="5" style:stroke-width="1.5" />
		<rect class="t hot oc" x="116" y="56" width="16" height="8" rx="2" />
	</g>
	<path
		class="t line c2 wire"
		d="M148,60H174"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 ? 0 : 1}
	/>
	<rect class="fill c1" x="178" y="12" width="44" height="14" rx="3" />
	{#each range(4) as r (r)}
		<rect
			class="t cell"
			class:hot={p >= 4 && KEEP[r]}
			style:opacity={p >= 4 && !KEEP[r] ? 0.18 : 1}
			style:transition-delay="{r * 70}ms"
			x="178"
			y={ry(12, r)}
			width="44"
			height="14"
			rx="2"
		/>
	{/each}
</svg>
