<!--
	Tile illustration, 6 phases: a table whose last column has two NULL (dashed) cells; a result column
	starts; the known values are copied across; the result has gaps where the NULLs were; a default
	value fills the first gap, then hops to the second, so the result has no gaps.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const NULL_ROWS = [1, 3];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="24" y="12" width="108" height="14" rx="3" />
	{#each range(5) as r (r)}
		{#each range(3) as c (c)}
			{#if c === 2 && NULL_ROWS.includes(r)}
				<rect class="null" x={cx(24, c, 34)} y={ry(12, r)} width="34" height="14" rx="2" />
			{:else}
				<rect
					class="t cell"
					class:hot={c === 2 && p === 2}
					x={cx(24, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/if}
		{/each}
	{/each}
	<g class="c3">
		<rect
			class="t fill ox"
			x="168"
			y="12"
			width="40"
			height="14"
			rx="3"
			style:opacity={p >= 1 ? 1 : 0}
			style:transform={p >= 1 ? 'none' : 'scaleX(0.1)'}
		/>
		{#each range(5) as r (r)}
			{@const gap = NULL_ROWS.includes(r)}
			{@const filled = r === 1 ? p >= 4 : r === 3 ? p >= 5 : p >= 2}
			{#if gap}
				<rect
					class="t null"
					x="168"
					y={ry(12, r)}
					width="40"
					height="14"
					rx="2"
					style:opacity={p >= 3 && !filled ? 1 : 0}
				/>
			{/if}
			<rect
				class="t cell oc"
				class:hot={gap}
				x="168"
				y={ry(12, r)}
				width="40"
				height="14"
				rx="2"
				style:opacity={filled ? 1 : 0}
				style:transform={filled ? 'none' : 'scale(0.4)'}
				style:transition-delay="{!gap && p === 2 ? r * 70 : 0}ms"
			/>
		{/each}
	</g>
	<g
		class="t"
		style:opacity={p >= 4 ? 1 : 0}
		style:transform={tr(0, p >= 5 ? ry(12, 3) - ry(12, 1) : 0)}
	>
		<rect class="hot" x="140" y={ry(12, 1)} width="20" height="14" rx="3" />
		<text class="label" x="150" y={ry(12, 1) + 11} text-anchor="middle">0</text>
	</g>
</svg>
