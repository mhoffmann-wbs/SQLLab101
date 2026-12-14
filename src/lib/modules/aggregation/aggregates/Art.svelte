<!-- Tile illustration: a column of values collapses into one result cell (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={40} cols={2} cellW={36} pickCols={[1]} />
	<path class="line draw" d="M126,62H152" pathLength="1" />
	<g class="c2">
		<rect class="fill" x="158" y="46" width="44" height="14" rx="3" />
		<rect class="soft" x="158" y="63" width="44" height="14" rx="2" />
	</g>
</svg>
