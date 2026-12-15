<!-- Tile illustration (phases): a wide table repeats the same value in one column (marked); one copy is edited
	and no longer matches the others (red); the repeats are folded into one small lookup table linked by a key. -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const W = 30;
	// column 1 repeats the same value in rows 0-3; row 2 gets edited
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as c (c)}
		<g class={c === 2 ? 'c2' : c === 0 ? 'c3' : 'c1'}>
			<rect class="fill" x={cx(14, c, W)} y="12" width={W} height="14" rx="3" />
			{#each range(4) as r (r)}
				<rect
					class="t cell"
					class:hot={c === 2 && p >= 1 && p < 4 && r !== 2}
					class:no={c === 2 && r === 2 && p >= 2 && p < 4}
					x={cx(14, c, W)}
					y={ry(12, r)}
					width={W}
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
	<!-- the edited copy differs: a mark in the cell -->
	<path
		class="t line bad wire"
		style="stroke-width: 1.5"
		d="M{cx(14, 2, W) + 8},{ry(12, 2) + 7}H{cx(14, 2, W) + 22}"
		pathLength="1"
		style:stroke-dashoffset={p >= 2 && p < 4 ? 0 : 1}
	/>
	<!-- repeats fold into a small lookup table -->
	<g class="t c2" style:opacity={p >= 4 ? 1 : 0} style:transform={p >= 4 ? 'none' : tr(-30, 0)}>
		<rect class="fill" x="160" y="12" width={W} height="14" rx="3" />
		<rect class="cell ok" x="160" y={ry(12, 0)} width={W} height="14" rx="2" />
	</g>
	<path
		class="t line c2 wire"
		d="M{cx(14, 2, W) + W + 2},{ry(12, 0) + 7}H158"
		pathLength="1"
		style:stroke-dashoffset={p >= 5 ? 0 : 1}
	/>
	<path
		class="t line c3 wire"
		d="M{cx(14, 2, W) + W + 2},{ry(12, 3) + 7}C120,{ry(12, 3) + 7} 130,{ry(12, 0) + 7} 158,{ry(
			12,
			0
		) + 7}"
		pathLength="1"
		style:stroke-dashoffset={p >= 5 ? 0 : 1}
	/>
</svg>
