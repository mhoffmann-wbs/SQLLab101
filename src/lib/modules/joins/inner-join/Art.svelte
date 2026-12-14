<!-- Tile illustration: two tables, only the matched rows are joined by a line; the others fade out (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={20} cols={2} rows={5} cellW={34} pickRows={[0, 1, 3]} dropRows={[2, 4]} />
	<TableArt x={150} cols={2} rows={4} cellW={34} tone="c2" pickRows={[0, 1, 2]} dropRows={[3]} />
	{#each [[0, 1], [1, 0], [3, 2]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.15}s"
			d="M93,{36 + a * 17}L150,{36 + b * 17}"
			pathLength="1"
		/>
	{/each}
</svg>
