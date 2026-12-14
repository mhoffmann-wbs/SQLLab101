<!-- Tile illustration: a named, dashed box (the WITH step) feeds into the table of the main query (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<rect class="guide" x="12" y="24" width="88" height="72" rx="6" />
	<TableArt x={20} y={32} cols={2} rows={3} cellW={34} tone="c2" pickRows={[0, 1, 2]} />
	<path class="line draw" style="--d: 0.2s" d="M104,60H146" pathLength="1" />
	<TableArt x={150} cols={2} rows={4} cellW={34} pickRows={[0, 2]} dropRows={[1, 3]} />
</svg>
