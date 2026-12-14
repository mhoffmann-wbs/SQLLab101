<!-- Tile illustration: a frame of three rows slides over a table and feeds one result cell (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={30} cols={2} rows={5} cellW={40} />
	<rect class="guide" x="26" y="42" width="91" height="56" rx="4" />
	<TableArt x={150} cols={1} rows={5} cellW={44} tone="c2" pickRows={[2]} />
	<path class="line draw" style="--d: 0.1s" d="M120,70L148,70" pathLength="1" />
</svg>
