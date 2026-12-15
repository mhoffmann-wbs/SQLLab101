<!--
	Tile illustration, 5 phases: a table with two NULL (dashed) cells; "= NULL" is tried and matches no
	row at all (every row turns red); it is swapped for IS NULL, which lights up the two NULL cells; the
	other rows fade, and the two rows that were found move up together.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const NULL_ROWS = [1, 3];
	const rank = (r: number) => NULL_ROWS.indexOf(r);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="12" y="12" width="153" height="14" rx="3" />
	{#each range(5) as r (r)}
		{@const found = rank(r) >= 0}
		<g
			class="t"
			style:opacity={p >= 3 && !found ? 0.15 : 1}
			style:transform={tr(0, p >= 4 && found ? (rank(r) - r) * 17 : 0)}
		>
			{#each range(4) as c (c)}
				{#if found && c === 2}
					<rect class="null" x={cx(12, c, 36)} y={ry(12, r)} width="36" height="14" rx="2" />
					<rect
						class="t hot"
						x={cx(12, c, 36)}
						y={ry(12, r)}
						width="36"
						height="14"
						rx="2"
						style:opacity={p >= 2 ? 1 : 0}
					/>
				{:else}
					<rect
						class="t cell"
						class:no={p === 1}
						class:ok={found && p >= 3}
						x={cx(12, c, 36)}
						y={ry(12, r)}
						width="36"
						height="14"
						rx="2"
					/>
				{/if}
			{/each}
		</g>
	{/each}
	<rect
		class="t ink"
		class:no={p === 1}
		class:lit={p >= 2}
		x="176"
		y="46"
		width="56"
		height="22"
		rx="5"
		style:opacity={p >= 1 ? 1 : 0}
	/>
	<text class="t label" x="204" y="61" text-anchor="middle" style:opacity={p === 1 ? 1 : 0}>
		= NULL
	</text>
	<text class="t label" x="204" y="61" text-anchor="middle" style:opacity={p >= 2 ? 1 : 0}>
		IS NULL
	</text>
</svg>
