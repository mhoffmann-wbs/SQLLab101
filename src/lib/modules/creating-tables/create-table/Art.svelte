<!-- Tile illustration: a new, empty table: only the header bar, the rows wait to be filled (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={50} cols={3} rows={0} cellW={40} />
	<g class="c2 reveal" style="--d: 0.1s">
		{#each [0, 1, 2] as c (c)}
			<rect class="soft" x={50 + c * 43} y="31" width="40" height="14" rx="2" />
		{/each}
	</g>
</svg>
