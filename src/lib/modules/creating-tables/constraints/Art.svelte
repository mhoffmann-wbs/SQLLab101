<!-- Tile illustration (phases): a table with a required (NOT NULL) column and a key column. A new row with an
	empty required cell arrives and is refused (red, slides away); a row with a duplicate key is refused the same
	way; the valid row is accepted (green) and stays. -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const W = 44;
	const X0 = 40;
	// incoming rows: 0 = NULL in a required cell, 1 = duplicate key, 2 = valid; arrival phase and the bad cell
	const ARRIVE = [1, 3, 5];
	const BAD = [1, 0, -1];
	const y = ry(12, 2);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as c (c)}
		<g class={c === 0 ? 'c3' : 'c1'}>
			<rect class="fill" x={cx(X0, c, W)} y="12" width={W} height="14" rx="3" />
			{#each range(2) as r (r)}
				<rect class="cell" x={cx(X0, c, W)} y={ry(12, r)} width={W} height="14" rx="2" />
			{/each}
		</g>
	{/each}
	{#each range(3) as k (k)}
		{@const here = p >= ARRIVE[k]}
		{@const refused = k < 2 && p === ARRIVE[k] + 1}
		{@const gone = k < 2 && p >= ARRIVE[k] + 2}
		<g
			class="t"
			style:opacity={here && !gone ? 1 : 0}
			style:transform={!here ? tr(0, 22) : gone ? tr(-16, 0) : 'none'}
		>
			{#each range(3) as c (c)}
				{#if BAD[k] === c && k === 0}
					<rect class="null" x={cx(X0, c, W)} {y} width={W} height="14" rx="2" />
				{/if}
				<rect
					class="t cell"
					class:no={refused && BAD[k] === c}
					class:ok={k === 2}
					style:opacity={k === 0 && c === 1 && !refused ? 0 : 1}
					x={cx(X0, c, W)}
					{y}
					width={W}
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
</svg>
