<!--
	Tile illustration, a story in 5 phases (ArtPhases): a table with a key column; the keys take their
	group colours; the rows slide together into coloured blocks; each block folds into one row that moves
	over to the result; a bar per group (its count) grows. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	// group of each row, its position once the rows are sorted by group, and each group's size
	const GROUP = [0, 1, 0, 2, 0];
	const SORTED = [0, 3, 1, 4, 2];
	const SIZE = [3, 1, 1];
	const FIRST = [true, true, false, true, false];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="t fill" x="20" y="12" width="73" height="14" rx="3" style:opacity={p >= 3 ? 0 : 1} />
	<rect
		class="t fill"
		x="124"
		y="12"
		width="73"
		height="14"
		rx="3"
		style:opacity={p >= 3 ? 1 : 0}
		style:transform={tr(p >= 3 ? 0 : -104)}
	/>
	{#each range(5) as r (r)}
		{@const to = p >= 3 ? GROUP[r] : p >= 2 ? SORTED[r] : r}
		<g
			class="t"
			style:--c={p >= 1 ? `var(--series-${GROUP[r] + 1})` : 'var(--ink-2)'}
			style:transform={tr(p >= 3 ? 104 : 0, (to - r) * P)}
			style:opacity={p >= 3 && !FIRST[r] ? 0 : 1}
			style:transition-delay="{r * 50}ms"
		>
			<rect
				class="t fill"
				x="20"
				y={ry(12, r)}
				width="30"
				height="14"
				rx="2"
				style:opacity={p >= 1 ? 0.85 : 0.35}
			/>
			<rect class="t cell" x="53" y={ry(12, r)} width="40" height="14" rx="2" />
		</g>
	{/each}
	{#each SIZE as n, g (g)}
		<rect
			class="t fill ox"
			style:--c="var(--series-{g + 1})"
			x="201"
			y={ry(12, g)}
			width={n * 10}
			height="14"
			rx="2"
			style:transform={p >= 4 ? 'none' : 'scaleX(0)'}
			style:opacity={p >= 4 ? 1 : 0}
			style:transition-delay="{g * 120}ms"
		/>
	{/each}
</svg>
