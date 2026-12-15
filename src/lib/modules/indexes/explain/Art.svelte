<!-- Tile illustration: a query plan as indented lines; hovering marks the full scan in the plan (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';

	// [indent, width, highlighted on hover]
	const lines: [number, number, boolean][] = [
		[0, 150, false],
		[22, 120, false],
		[44, 80, false],
		[22, 110, true],
		[44, 90, true]
	];
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	{#each lines as [x, w, hot], i (i)}
		{#if x > 0}<path class="axis" d="M{36 + x - 14},{22 + i * 19}h10" />{/if}
		<rect
			class={hot ? 'soft turn' : 'soft'}
			style="--to: var(--critical); --i: {i}"
			x={36 + x}
			y={16 + i * 19}
			width={w}
			height="12"
			rx="3"
		/>
	{/each}
	<rect class="fill c2 reveal" x="30" y="72" width="4" height="30" rx="2" />
</svg>
