<!-- Tile illustration: three columns whose cells are shaped by their type (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<g class="c1">
		<rect class="fill" x="30" y="18" width="50" height="14" rx="3" />
		{#each [0, 1, 2, 3] as r (r)}
			<rect class="soft" x="56" y={35 + r * 17} width="24" height="14" rx="3" />
		{/each}
	</g>
	<g class="c2">
		<rect class="fill" x="86" y="18" width="70" height="14" rx="3" />
		{#each [0, 1, 2, 3] as r (r)}
			<rect class="soft" x="86" y={35 + r * 17} width={[62, 48, 56, 40][r]} height="14" rx="3" />
		{/each}
	</g>
	<g class="c3">
		<rect class="fill" x="162" y="18" width="48" height="14" rx="3" />
		{#each [0, 1, 2, 3] as r (r)}
			<rect class="soft" x="162" y={35 + r * 17} width="48" height="14" rx="3" />
			<rect class="fill" x="170" y={40 + r * 17} width="5" height="4" rx="1" />
			<rect class="fill" x="180" y={40 + r * 17} width="5" height="4" rx="1" />
		{/each}
	</g>
</svg>
