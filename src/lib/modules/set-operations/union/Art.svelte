<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): two small tables are stacked into one
	result under UNION; the row that appears in both is flagged red and dropped, and the rows close ranks.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	// source rows: table 1 (y 10, 27, 44), table 2 (y 66, 83, 100); widths; row 4 repeats row 2
	const FROM = [10, 27, 44, 66, 83, 100];
	const W = [46, 30, 40, 40, 30, 44];
	const slot = (i: number) => (i === 5 && p >= 4 ? 4 : i);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="guide" x="136" y="4" width="66" height="112" rx="6" />
	<text class="t label" x="100" y="60" text-anchor="middle" style:opacity={p >= 1 ? 1 : 0}>
		UNION
	</text>
	{#each range(6) as i (i)}
		{@const moved = p >= (i < 3 ? 1 : 2)}
		{@const dup = i === 4}
		<g
			class="t {i < 3 ? 'c1' : 'c2'}"
			style:transform={tr(moved ? 118 : 0, moved ? 10 + slot(i) * P - FROM[i] : 0)}
			style:opacity={dup && p >= 4 ? 0 : 1}
			style:transition-delay="{(i % 3) * 90}ms"
		>
			<rect
				class="t cell"
				class:no={dup && p >= 3}
				x="24"
				y={FROM[i]}
				width={W[i]}
				height="14"
				rx="2"
			/>
		</g>
	{/each}
	<!-- the twin of the repeated row, already in the result, also flagged -->
	<rect
		class="t no"
		x="142"
		y={10 + 1 * P}
		width={W[1]}
		height="14"
		rx="2"
		style:opacity={p >= 3 && p < 4 ? 0.9 : 0}
	/>
</svg>
