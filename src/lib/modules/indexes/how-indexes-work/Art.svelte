<!-- Tile illustration: a small B-tree; hovering draws the path from the root down to one entry (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<rect class="ink" x="90" y="10" width="60" height="18" rx="4" />
	{#each [0, 1, 2] as i (i)}
		<path class="axis" d="M{105 + i * 15},28L{40 + i * 80},62" />
		<rect class="ink" x={14 + i * 80} y="62" width="52" height="18" rx="4" />
		{#each [0, 1, 2] as j (j)}
			<rect
				class={i === 1 && j === 1 ? 'soft turn' : 'soft'}
				style="--to: var(--series-2)"
				x={18 + i * 80 + j * 16}
				y="66"
				width="12"
				height="10"
				rx="2"
			/>
		{/each}
	{/each}
	<path class="line c2 draw" d="M120,28L120,62" pathLength="1" />
	<path class="line c2 draw" style="--d: 0.6s" d="M120,80L120,98" pathLength="1" />
	<rect class="fill c2 reveal" style="--d: 0.9s" x="96" y="98" width="48" height="10" rx="2" />
</svg>
