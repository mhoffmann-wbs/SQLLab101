<!-- Tile illustration: two small tables joined by a key line (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={14} y={20} cols={2} rows={3} cellW={30} pickRows={[1]} />
	<TableArt x={130} y={20} cols={3} rows={4} cellW={30} tone="c2" pickRows={[0, 2]} />
	<path class="line c2 dashed" d="M74,55 C100,55 100,38 130,38" style="stroke-width: 1.8" />
	<circle class="dot c2" cx="74" cy="55" r="3.5" />
</svg>
