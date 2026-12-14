<!-- Tile illustration: a table keeps all its rows while a new column (the window value) is added (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={24} cols={2} rows={5} cellW={44} />
	<path class="line draw" style="--d: 0.1s" d="M126,56L146,56" pathLength="1" />
	<TableArt x={158} cols={3} rows={5} cellW={18} tone="c2" pickCols={[2]} />
	<rect class="guide" x="20" y="36" width="188" height="34" rx="5" />
</svg>
