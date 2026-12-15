<!-- Tile illustration (phases): an existing table; a dashed slot opens on the right; the new column's header
	grows in; its cells appear as NULL; then two of them are filled in (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const X = cx(24, 3, 40);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(3) as c (c)}
		<rect class="fill" x={cx(24, c, 40)} y="12" width="40" height="14" rx="3" />
		{#each range(4) as r (r)}
			<rect class="cell" x={cx(24, c, 40)} y={ry(12, r)} width="40" height="14" rx="2" />
		{/each}
	{/each}
	<rect
		class="t ghost c2"
		x={X}
		y="12"
		width="40"
		height="82"
		rx="3"
		style:opacity={p === 1 ? 1 : 0}
	/>
	<g class="c2">
		<rect
			class="t fill ox"
			x={X}
			y="12"
			width="40"
			height="14"
			rx="3"
			style:opacity={p >= 2 ? 1 : 0}
			style:transform={p >= 2 ? 'none' : 'scaleX(0.1)'}
		/>
		{#each range(4) as r (r)}
			{@const filled = p >= 4 && r < 2}
			<rect
				class="t null"
				x={X}
				y={ry(12, r)}
				width="40"
				height="14"
				rx="2"
				style:opacity={p >= 3 && !filled ? 1 : 0}
				style:transition-delay="{p >= 3 ? r * 80 : 0}ms"
			/>
			<rect
				class="t cell"
				class:ok={filled}
				x={X}
				y={ry(12, r)}
				width="40"
				height="14"
				rx="2"
				style:opacity={filled ? 1 : 0}
			/>
		{/each}
	</g>
</svg>
