<!-- Tile illustration: repeated rows fade out (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={50} cols={4} cellW={34} pickRows={[0, 2, 4]} dropRows={[1, 3]} />
</svg>
