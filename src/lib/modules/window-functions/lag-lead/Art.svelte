<!-- Tile illustration: each row looks at the row above it (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={50} cols={2} rows={5} cellW={44} pickRows={[2]} />
	<TableArt x={150} cols={1} rows={5} cellW={44} tone="c2" pickRows={[2]} />
	{#each [0, 1, 2, 3] as i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.12}s"
			d="M{48},{63 + i * 17}C{30},{63 + i * 17} {30},{46 + i * 17} {48},{46 + i * 17}"
			pathLength="1"
		/>
	{/each}
</svg>
