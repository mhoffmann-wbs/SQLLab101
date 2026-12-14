<!-- Tile illustration: a chain of three tables, each linked to the next by lines (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={10} cols={2} rows={4} cellW={18} pickRows={[0, 2]} />
	<TableArt x={100} cols={2} rows={4} cellW={18} tone="c2" pickRows={[0, 1, 2]} />
	<TableArt x={190} cols={2} rows={4} cellW={18} tone="c3" pickRows={[1, 2]} />
	{#each [[0, 0], [2, 2]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.15}s"
			d="M49,{36 + a * 17}L100,{36 + b * 17}"
			pathLength="1"
		/>
	{/each}
	{#each [[0, 1], [1, 2], [2, 2]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.4 + i * 0.15}s"
			d="M139,{36 + a * 17}L190,{36 + b * 17}"
			pathLength="1"
		/>
	{/each}
</svg>
