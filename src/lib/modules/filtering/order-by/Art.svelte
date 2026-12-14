<!-- Tile illustration: bars that sort themselves from short to tall on hover (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';

	// Bar heights in the unsorted order; --x0 is how far each bar starts from its sorted slot.
	const bars = [
		{ h: 52, slot: 2, from: 0 },
		{ h: 24, slot: 0, from: 1 },
		{ h: 70, slot: 4, from: 2 },
		{ h: 38, slot: 1, from: 3 },
		{ h: 60, slot: 3, from: 4 }
	];
	const step = 34;
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<line class="axis" x1="30" y1="100" x2="210" y2="100" />
	{#each bars as b (b.from)}
		<g
			class="move c{(b.slot % 3) + 1}"
			style="--x0: {(b.from - b.slot) * step}px; --y0: 0px; --x1: 0px; --y1: 0px; --i: {b.slot}"
		>
			<rect class="fill" x={36 + b.slot * step} y={100 - b.h} width="24" height={b.h} rx="3" />
		</g>
	{/each}
</svg>
