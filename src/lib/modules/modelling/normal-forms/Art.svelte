<!-- Tile illustration (phases): one wide table with a repeating group of columns (hot); the repeating columns
	lift out and move aside, then a key column is copied to link them; the result is two narrow tables
	joined by a key. -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const W = 24;
	// wide table columns 0-1 stay, 2-3 move to the second table (shrunk to 2 distinct rows)
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<!-- columns 0-1 stay put -->
	{#each range(2) as c (c)}
		<g class={c === 0 ? 'c3' : 'c1'}>
			<rect class="fill" x={cx(14, c, W)} y="12" width={W} height="14" rx="3" />
			{#each range(4) as r (r)}
				<rect class="cell" x={cx(14, c, W)} y={ry(12, r)} width={W} height="14" rx="2" />
			{/each}
		</g>
	{/each}
	<!-- columns 2-3 repeat values; they are marked, then move to the right as their own table -->
	{#each range(2) as c (c)}
		<g
			class="t c2"
			style:transform={p >= 3 ? tr(110, 0) : 'none'}
			style:transition-delay="{c * 60}ms"
		>
			<rect class="fill" x={cx(14, c + 2, W)} y="12" width={W} height="14" rx="3" />
			{#each range(4) as r (r)}
				<rect
					class="t cell"
					class:hot={p >= 1 && p < 3 && r % 2 === 1}
					x={cx(14, c + 2, W)}
					y={ry(12, r)}
					width={W}
					height="14"
					rx="2"
					style:opacity={p >= 4 && r >= 2 ? 0 : 1}
				/>
			{/each}
		</g>
	{/each}
	<!-- key copied into the new table, linked back -->
	<g class="t c3" style:opacity={p >= 4 ? 1 : 0}>
		<rect class="fill" x="142" y="12" width={W} height="14" rx="3" />
		{#each range(2) as r (r)}
			<rect class="cell" x="142" y={ry(12, r)} width={W} height="14" rx="2" />
		{/each}
	</g>
	<path
		class="t line c3 wire"
		d="M67,{ry(12, 0) + 7}H140"
		pathLength="1"
		style:stroke-dashoffset={p >= 5 ? 0 : 1}
	/>
</svg>
