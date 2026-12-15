<!-- Tile illustration: index entries sorted in groups; hovering lights one unbroken run in the middle group (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	{#each [0, 1, 2] as g (g)}
		<rect class="fill c{g + 1}" x={30 + g * 62} y="14" width="54" height="12" rx="3" />
		{#each [0, 1, 2, 3] as r (r)}
			<rect
				class={g === 1 && r < 3 ? 'soft cell turn' : 'soft cell'}
				style="--c: var(--grid); --to: var(--series-2); --i: {r}"
				x={30 + g * 62}
				y={32 + r * 17}
				width="54"
				height="12"
				rx="2"
			/>
		{/each}
	{/each}
	<rect class="guide reveal" x="88" y="28" width="62" height="54" rx="4" />
</svg>
