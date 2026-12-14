<!-- Tile illustration: a column of values feeds one value box, which then filters the rows (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={14} cols={1} rows={4} cellW={44} pickCols={[0]} />
	<path class="line draw" style="--d: 0.1s" d="M62,52L110,52" pathLength="1" />
	<g class="c2">
		<rect class="soft" x="110" y="38" width="36" height="28" rx="4" />
		<rect class="fill pop" style="--i: 1" x="120" y="48" width="16" height="8" rx="2" />
	</g>
	<path class="guide fade" style="--d: 0.5s" d="M150,52L178,52" />
	<TableArt x={178} cols={1} rows={4} cellW={44} pickRows={[1, 3]} dropRows={[0, 2]} />
</svg>
