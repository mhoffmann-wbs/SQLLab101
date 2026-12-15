<!-- Tile illustration (phases): a small B-tree. The lookup enters at the root, one branch lights up, then one leaf,
	then a single entry, and a line drops to the one matching row. -->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as i (i)}
		<path class="axis" d="M{105 + i * 15},28L{40 + i * 80},62" />
		<rect
			class="t ink"
			class:lit={i === 1 && p >= 3}
			x={14 + i * 80}
			y="62"
			width="52"
			height="18"
			rx="4"
		/>
		{#each range(3) as j (j)}
			<rect
				class="t soft"
				class:hot={i === 1 && j === 1 && p >= 4}
				x={18 + i * 80 + j * 16}
				y="66"
				width="12"
				height="10"
				rx="2"
			/>
		{/each}
	{/each}
	<rect class="t ink" class:lit={p >= 1} x="90" y="10" width="60" height="18" rx="4" />
	<path
		class="t line c2 wire"
		d="M120,28L120,62"
		pathLength="1"
		style:stroke-dashoffset={p >= 2 ? 0 : 1}
	/>
	<path
		class="t line c2 wire"
		d="M120,80L120,96"
		pathLength="1"
		style:stroke-dashoffset={p >= 4 ? 0 : 1}
	/>
	<rect
		class="t fill c2 oc"
		x="96"
		y="98"
		width="48"
		height="12"
		rx="3"
		style:opacity={p >= 5 ? 1 : 0}
		style:transform={p >= 5 ? 'none' : 'scale(0.3)'}
	/>
</svg>
