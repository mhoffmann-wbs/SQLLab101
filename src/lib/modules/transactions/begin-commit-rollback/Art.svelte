<!-- Tile illustration: three statements in one transaction; hovering applies them to the table together (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<rect class="guide" x="14" y="18" width="92" height="84" rx="6" />
	{#each [0, 1, 2] as i (i)}
		<rect class="soft c3" x="24" y={32 + i * 22} width={72 - i * 12} height="12" rx="3" />
	{/each}
	<path class="line draw" d="M108,60H132" pathLength="1" />
	<TableArt x={138} cols={2} rows={5} cellW={40} pickRows={[0, 2, 3]} />
</svg>
