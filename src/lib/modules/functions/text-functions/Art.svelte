<!-- Tile illustration: a column of texts and the shorter texts a function makes of them (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';

	// Widths of the original texts and of the shortened results.
	const rows = [
		{ from: 72, to: 36 },
		{ from: 54, to: 30 },
		{ from: 84, to: 42 },
		{ from: 62, to: 24 },
		{ from: 76, to: 36 }
	];
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<rect class="fill" x="22" y="12" width="96" height="14" rx="3" />
	{#each rows as r, i (i)}
		<rect class="soft" x="22" y={29 + i * 17} width={r.from} height="14" rx="2" />
	{/each}
	<path class="line draw" d="M126,62H142" pathLength="1" />
	<g class="c2">
		<rect class="fill" x="150" y="12" width="68" height="14" rx="3" />
		{#each rows as r, i (i)}
			<rect
				class="fill grow-x"
				style="--i: {i}"
				x="150"
				y={29 + i * 17}
				width={r.to}
				height="14"
				rx="2"
			/>
		{/each}
	</g>
</svg>
