<!-- Tile illustration: a row with a NULL cell gets neither TRUE nor FALSE and fades out (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={30} cols={4} cellW={34} pickRows={[0, 3]} dropRows={[1, 2, 4]} nulls={[[2, 1]]} />
	<g class="c2">
		<rect class="fill" x="184" y="29" width="26" height="14" rx="3" />
		<rect class="soft" x="184" y="46" width="26" height="14" rx="3" />
		<rect class="guide" x="184" y="63" width="26" height="14" rx="3" />
		<rect class="fill" x="184" y="80" width="26" height="14" rx="3" />
		<rect class="soft" x="184" y="97" width="26" height="14" rx="3" />
	</g>
</svg>
