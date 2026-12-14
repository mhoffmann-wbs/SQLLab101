<!-- Tile illustration: two tables linked through a junction table in the middle (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={8} cols={1} rows={3} cellW={46} pickRows={[0, 2]} />
	<TableArt x={96} cols={2} rows={4} cellW={22} tone="c3" pickRows={[0, 1, 2, 3]} />
	<TableArt x={184} cols={1} rows={3} cellW={46} tone="c2" pickRows={[0, 1]} />
	{#each [[0, 0], [0, 1], [2, 2], [2, 3]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.12}s; --c: var(--series-1); stroke-width: 1.5"
			d="M54,{37 + a * 17}L96,{37 + b * 17}"
			pathLength="1"
		/>
	{/each}
	{#each [[0, 0], [1, 1], [2, 0], [3, 1]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.2 + i * 0.12}s; --c: var(--series-2); stroke-width: 1.5"
			d="M143,{37 + a * 17}L184,{37 + b * 17}"
			pathLength="1"
		/>
	{/each}
</svg>
