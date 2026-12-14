<!-- Tile illustration: two stacked tables are merged into one longer table (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={14} y={10} cols={2} rows={2} cellW={34} tone="c1" pickRows={[0, 1]} />
	<TableArt x={14} y={72} cols={2} rows={2} cellW={34} tone="c2" pickRows={[0, 1]} />
	<path class="line draw" style="--d: 0.2s" d="M100,60H138" pathLength="1" />
	<rect class="guide" x="142" y="6" width="88" height="108" rx="6" />
	<TableArt x={150} y={12} cols={2} rows={5} cellW={34} tone="c3" pickRows={[1, 3]} />
</svg>
