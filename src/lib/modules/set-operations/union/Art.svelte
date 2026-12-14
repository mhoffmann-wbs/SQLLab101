<!-- Tile illustration: two small tables stack into one taller table (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={24} y={8} cols={1} rows={3} cellW={46} tone="c1" />
	<TableArt x={24} y={64} cols={1} rows={3} cellW={46} tone="c2" />
	<path class="line draw" style="--d: 0.1s" d="M84,54L128,54" pathLength="1" />
	<TableArt x={142} y={8} cols={1} rows={6} cellW={46} tone="c1" pickRows={[3, 4, 5]} />
</svg>
