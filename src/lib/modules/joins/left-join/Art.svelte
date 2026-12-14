<!-- Tile illustration: every left row is kept; the one without a partner is joined to a NULL row (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={20} cols={2} rows={4} cellW={34} pickRows={[0, 1, 2, 3]} />
	<TableArt
		x={150}
		cols={2}
		rows={4}
		cellW={34}
		tone="c2"
		pickRows={[0, 1, 2]}
		nulls={[
			[3, 0],
			[3, 1]
		]}
	/>
	{#each [[0, 1], [1, 0], [2, 2]] as [a, b], i (i)}
		<path
			class="line draw"
			style="--d: {0.1 + i * 0.15}s"
			d="M93,{36 + a * 17}L150,{36 + b * 17}"
			pathLength="1"
		/>
	{/each}
	<path class="guide fade" style="--d: 0.55s" d="M93,87L150,87" />
</svg>
