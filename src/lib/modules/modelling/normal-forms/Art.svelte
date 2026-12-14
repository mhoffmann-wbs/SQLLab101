<!-- Tile illustration: one wide table is split into two narrow ones (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={14} cols={4} rows={4} cellW={20} pickCols={[2, 3]} />
	<path class="line c2" d="M108 36 H122 M117 31 L122 36 L117 41" />
	<TableArt x={128} y={12} cols={2} rows={4} cellW={20} />
	<TableArt x={187} y={12} cols={2} rows={2} cellW={20} tone="c2" />
</svg>
