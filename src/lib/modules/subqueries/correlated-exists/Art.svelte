<!-- Tile illustration: every row of the left table sends a probe into the right table (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={20} cols={2} rows={4} cellW={34} pickRows={[1, 3]} dropRows={[0, 2]} />
	<TableArt x={150} cols={2} rows={4} cellW={34} tone="c2" pickRows={[0, 2]} />
	{#each [[0, 1], [1, 0], [2, 3], [3, 2]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.15}s"
			d="M93,{36 + a * 17}C120,{36 + a * 17} 125,{36 + b * 17} 150,{36 + b * 17}"
			pathLength="1"
		/>
	{/each}
</svg>
