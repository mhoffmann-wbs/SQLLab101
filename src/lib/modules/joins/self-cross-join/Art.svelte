<!-- Tile illustration: one table with arrows pointing from its rows back into itself (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={60} cols={2} rows={5} cellW={34} pickRows={[0, 1]} />
	{#each [[1, 0], [2, 0], [3, 1], [4, 1]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.15}s; --c: var(--series-2)"
			d="M134,{36 + a * 17}C{170 + (a - b) * 8},{36 + a * 17} {170 + (a - b) * 8},{36 +
				b * 17} 136,{36 + b * 17}"
			pathLength="1"
		/>
		<circle class="dot c2" cx="136" cy={36 + b * 17} r="3" />
	{/each}
</svg>
