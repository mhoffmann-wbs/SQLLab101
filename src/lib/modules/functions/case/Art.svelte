<!-- Tile illustration: one input forks into three branches, each ending in a different value (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';

	const ends = [
		{ y: 22, c: 'c1' },
		{ y: 60, c: 'c2' },
		{ y: 98, c: 'c3' }
	];
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<rect class="fill" x="22" y="52" width="40" height="16" rx="3" />
	{#each ends as e, i (i)}
		<path
			class="line draw {e.c}"
			style="--d: {0.1 + i * 0.2}s"
			d="M62,60C100,60 100,{e.y} 150,{e.y}"
			pathLength="1"
		/>
		<g class={e.c}>
			<rect
				class="fill pop"
				style="--i: {i + 3}"
				x="150"
				y={e.y - 8}
				width="68"
				height="16"
				rx="3"
			/>
		</g>
	{/each}
</svg>
