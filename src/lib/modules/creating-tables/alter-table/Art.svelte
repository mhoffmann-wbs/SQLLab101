<!-- Tile illustration: a table gets one more column, filled with NULL (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={30} cols={3} cellW={34} />
	<TableArt
		x={147}
		cols={1}
		cellW={34}
		tone="c2"
		nulls={[
			[0, 0],
			[1, 0],
			[2, 0],
			[3, 0],
			[4, 0]
		]}
	/>
</svg>
