<!-- Tile illustration (phases): CREATE TABLE names the table, then the columns are defined one by one (header
	bars grow in), the row slots appear empty (dashed) and the first row is inserted. -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const TYPES = ['c1', 'c2', 'c3'];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect
		class="t guide"
		x="36"
		y="8"
		width="168"
		height="22"
		rx="4"
		style:opacity={p === 0 ? 1 : 0}
	/>
	<text class="t label" x="120" y="24" text-anchor="middle" style:opacity={p === 0 ? 1 : 0}>
		CREATE TABLE
	</text>
	{#each range(3) as c (c)}
		{@const shown = p > c}
		<g class={TYPES[c]}>
			<rect
				class="t fill ox"
				x={cx(40, c, 50)}
				y="12"
				width="50"
				height="14"
				rx="3"
				style:opacity={shown ? 1 : 0}
				style:transform={shown ? 'none' : 'scaleX(0.1)'}
			/>
			<!-- type chip under the name -->
			<rect
				class="t soft"
				x={cx(40, c, 50)}
				y="29"
				width={[22, 34, 28][c]}
				height="8"
				rx="3"
				style:opacity={shown ? 1 : 0}
				style:transition-delay="{shown ? 200 : 0}ms"
			/>
			{#each range(3) as r (r)}
				<rect
					class="t null"
					x={cx(40, c, 50)}
					y={ry(24, r)}
					width="50"
					height="14"
					rx="2"
					style:opacity={p >= 4 ? 1 : 0}
					style:transition-delay="{p >= 4 ? r * 90 + c * 40 : 0}ms"
				/>
			{/each}
			<rect
				class="t cell ok"
				x={cx(40, c, 50)}
				y={ry(24, 0)}
				width="50"
				height="14"
				rx="2"
				style:opacity={p >= 5 ? 1 : 0}
				style:transition-delay="{p >= 5 ? c * 80 : 0}ms"
			/>
		</g>
	{/each}
</svg>
