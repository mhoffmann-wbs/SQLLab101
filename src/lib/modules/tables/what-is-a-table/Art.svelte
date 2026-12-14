<!-- Tile illustration: a table whose second row and third column light up (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={30} cols={5} cellW={34} pickRows={[1]} pickCols={[2]} />
</svg>
