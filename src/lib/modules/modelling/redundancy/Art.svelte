<!-- Tile illustration: one wide table with a repeated column; hovering turns the repeats into a mismatch (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={24} cols={5} rows={5} cellW={30} pickCols={[1]} />
	<g class="bad">
		<rect class="soft" x="57" y="63" width="30" height="14" rx="2" />
		<rect class="soft" x="57" y="97" width="30" height="14" rx="2" />
	</g>
</svg>
