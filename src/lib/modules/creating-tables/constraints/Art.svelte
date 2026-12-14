<!-- Tile illustration: a table whose last row is refused (faded) and a NULL cell that is not allowed (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={50} cols={3} rows={4} cellW={40} dropRows={[3]} nulls={[[3, 1]]} />
</svg>
