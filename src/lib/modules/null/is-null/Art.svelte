<!-- Tile illustration: the rows with a NULL cell are the ones picked out (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt
		x={40}
		pickRows={[1, 3]}
		dropRows={[0, 2, 4]}
		nulls={[
			[1, 2],
			[3, 2]
		]}
	/>
</svg>
