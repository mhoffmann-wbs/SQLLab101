<!-- Tile illustration: decimal values on a number line snap to the nearest whole number (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';

	const step = 48;
	const x0 = 36;
	// Start offset (px) from the whole number each dot lands on.
	const dots = [
		{ whole: 0, off: 14, i: 0 },
		{ whole: 1, off: -16, i: 1 },
		{ whole: 2, off: 11, i: 2 },
		{ whole: 3, off: -9, i: 3 }
	];
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<line class="axis" x1="20" y1="70" x2="220" y2="70" />
	{#each dots as d (d.whole)}
		<line class="axis" x1={x0 + d.whole * step} y1="60" x2={x0 + d.whole * step} y2="80" />
		<g
			class="move c{d.whole + 1 > 3 ? 1 : d.whole + 1}"
			style="--x0: {d.off}px; --y0: -22px; --x1: 0px; --y1: 0px; --i: {d.i}"
		>
			<circle class="dot" cx={x0 + d.whole * step} cy="48" r="7" />
		</g>
	{/each}
</svg>
