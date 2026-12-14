<!-- Tile illustration: a NULL column next to a result column where the gaps are filled (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt
		x={30}
		cols={3}
		cellW={34}
		nulls={[
			[1, 2],
			[3, 2]
		]}
	/>
	<path class="line draw" d="M144,62H162" pathLength="1" />
	<g class="c2">
		<rect class="fill" x="168" y="12" width="40" height="14" rx="3" />
		<rect class="soft" x="168" y="29" width="40" height="14" rx="2" />
		<rect class="fill" x="168" y="46" width="40" height="14" rx="2" />
		<rect class="soft" x="168" y="63" width="40" height="14" rx="2" />
		<rect class="fill" x="168" y="80" width="40" height="14" rx="2" />
		<rect class="soft" x="168" y="97" width="40" height="14" rx="2" />
	</g>
</svg>
