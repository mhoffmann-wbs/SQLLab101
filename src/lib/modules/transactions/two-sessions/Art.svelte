<!-- Tile illustration: two sessions reach for the same row; hovering lets the first through while the second waits (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<circle class="dot c1" cx="26" cy="36" r="9" />
	<circle class="dot c2" cx="26" cy="88" r="9" />
	<TableArt x={110} cols={3} rows={5} cellW={36} pickRows={[2]} />
	<path class="line c1 draw" d="M38,36C70,36 80,70 108,70" pathLength="1" />
	<path class="line c2 dashed" d="M38,88H80" />
	<rect class="guide" x="84" y="80" width="14" height="16" rx="3" />
</svg>
