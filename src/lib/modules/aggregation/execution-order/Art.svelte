<!-- Tile illustration: clause bars stacked in the order SQL runs them (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';

	const widths = [150, 120, 130, 100, 140, 110];
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	{#each widths as w, i (i)}
		<g class={i % 2 ? 'c2' : 'c1'}>
			<rect class="soft" x="30" y={14 + i * 16} width={w} height="12" rx="2" />
			<circle class="dot pop" style="--i: {i}" cx="212" cy={20 + i * 16} r="5" />
		</g>
	{/each}
	<path class="line draw" d="M200,18V100" pathLength="1" />
</svg>
