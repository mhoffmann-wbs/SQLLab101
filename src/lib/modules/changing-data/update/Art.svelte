<!-- Tile illustration: some rows of a table get a new value in one column (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={30} cols={4} cellW={34} pickRows={[1, 3]} />
	<g class="c2">
		<rect class="fill" x="184" y="46" width="26" height="14" rx="3" />
		<rect class="fill" x="184" y="80" width="26" height="14" rx="3" />
	</g>
</svg>
