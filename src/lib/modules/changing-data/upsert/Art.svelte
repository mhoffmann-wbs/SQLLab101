<!-- Tile illustration: an incoming row replaces an existing one, another one is added (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={110} cols={3} rows={4} cellW={36} pickRows={[1]} />
	<g class="c2">
		<rect class="fill" x="12" y="46" width="30" height="14" rx="2" />
		<rect class="fill" x="12" y="80" width="30" height="14" rx="2" />
	</g>
	<path class="line c2 draw" d="M46,53H106" pathLength="1" />
	<path class="line c2 draw" style="--d: 0.2s" d="M46,87C70,87 82,104 106,104" pathLength="1" />
	<g class="c2 reveal" style="--d: 0.3s">
		{#each [0, 1, 2] as c (c)}
			<rect class="fill" x={110 + c * 39} y="97" width="36" height="14" rx="2" />
		{/each}
	</g>
</svg>
