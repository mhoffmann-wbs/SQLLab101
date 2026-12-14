<!-- Tile illustration: child rows point to rows of a parent table; one child row has faded out (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={20} cols={2} rows={4} cellW={34} pickRows={[0, 1, 2]} dropRows={[3]} />
	<TableArt x={150} cols={2} rows={4} cellW={34} tone="c2" pickRows={[0, 1, 2]} dropRows={[3]} />
	{#each [[0, 1], [1, 0], [2, 2]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.15}s"
			d="M150,{36 + b * 17}L93,{36 + a * 17}"
			pathLength="1"
		/>
	{/each}
</svg>
