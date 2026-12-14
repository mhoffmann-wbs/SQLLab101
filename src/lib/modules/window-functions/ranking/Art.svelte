<!-- Tile illustration: rows sorted by a value get numbers 1, 2, 2, 3 (a tie shares a number); see art.css. -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={30} cols={2} rows={5} cellW={40} />
	<TableArt x={140} cols={1} rows={5} cellW={20} tone="c2" pickRows={[0]} />
	<TableArt x={180} cols={1} rows={5} cellW={20} tone="c3" pickRows={[0]} />
	<path class="line draw" style="--d: 0.1s" d="M118,56L134,56" pathLength="1" />
</svg>
