<!-- Tile illustration: matched rows are joined by lines; the lonely rows on both sides are kept with a dashed stub (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={20} cols={2} rows={4} cellW={34} pickRows={[0, 1, 2, 3]} />
	<TableArt x={150} cols={2} rows={4} cellW={34} tone="c2" pickRows={[0, 1, 2, 3]} />
	{#each [[0, 1], [1, 2], [2, 3]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.15}s"
			d="M93,{36 + a * 17}L150,{36 + b * 17}"
			pathLength="1"
		/>
	{/each}
	<g class="bad">
		<path class="guide fade" style="--d: 0.5s" d="M93,87L118,87" />
		<circle class="dot fade" style="--d: 0.5s" cx="121" cy="87" r="3.5" />
		<path class="guide fade" style="--d: 0.5s" d="M125,36L150,36" />
		<circle class="dot fade" style="--d: 0.5s" cx="122" cy="36" r="3.5" />
	</g>
</svg>
