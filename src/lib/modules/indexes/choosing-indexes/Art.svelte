<!-- Tile illustration (phases): an index is a sorted list in groups (one per leading column). A query that filters
	on the first column lights one unbroken run; a query that filters only on the second column is scattered
	across every group (red); the first-column run is the one that uses the index and stays lit at rest. -->
<script lang="ts">
	import { ART_H, ART_W, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	// entries of group g: 4 rows; row r of the second column is one of two values
	const SECOND = [
		[0, 1, 0, 1],
		[0, 1, 0, 1],
		[0, 1, 0, 1]
	];
	const lit = (g: number, r: number) => p >= 3 && g === 1 && r < 3;
	const scattered = (g: number, r: number) => p >= 1 && p <= 2 && SECOND[g][r] === 1;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as g (g)}
		<rect class="fill c{g + 1}" x={30 + g * 62} y="12" width="54" height="14" rx="3" />
		{#each range(4) as r (r)}
			<g class="c{g + 1}">
				<rect
					class="t cell"
					class:hot={lit(g, r)}
					class:no={scattered(g, r)}
					x={30 + g * 62}
					y={ry(12, r)}
					width="54"
					height="14"
					rx="2"
				/>
			</g>
		{/each}
	{/each}
	<rect
		class="t guide"
		x="84"
		y="26"
		width="64"
		height="54"
		rx="4"
		style:opacity={p >= 4 ? 1 : 0}
	/>
	<path
		class="t line c3 wire"
		d="M92,100H140M134,95L140,100L134,105"
		pathLength="1"
		style:stroke-dashoffset={p >= 5 ? 0 : 1}
	/>
</svg>
