<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): WHERE picks two rows (orange), they turn
	red, shrink away, and the rows below move up to close the gap; dashed outlines show the space
	the table lost.
-->
<script lang="ts">
	import { ART_H, ART_W, P, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const GONE = [false, true, false, true, false];
	// how many deleted rows lie above row r
	const SHIFT = [0, 0, 1, 1, 2];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="46" y="12" width="147" height="14" rx="3" />
	<text
		class="t label"
		x="120"
		y="110"
		text-anchor="middle"
		style:opacity={p >= 1 && p <= 3 ? 1 : 0}
	>
		WHERE
	</text>
	{#each range(5) as r (r)}
		<g
			class="t oc"
			style:opacity={GONE[r] && p >= 3 ? 0 : p >= 1 && !GONE[r] && p < 4 ? 0.55 : 1}
			style:transform="{tr(0, p >= 4 ? -SHIFT[r] * P : 0)} scale({GONE[r] && p >= 3 ? 0.6 : 1})"
		>
			{#each range(4) as c (c)}
				<rect
					class="t cell"
					class:hot={GONE[r] && p === 1}
					class:no={GONE[r] && p >= 2}
					style:transition-delay="{c * 40}ms"
					x={cx(46, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
	<!-- the two rows the table lost -->
	{#each [3, 4] as r (r)}
		<rect
			class="t ghost bad"
			x="46"
			y={ry(12, r)}
			width="147"
			height="14"
			rx="2"
			style:opacity={p >= 4 ? 0.8 : 0}
			style:transition-delay="{p >= 4 ? 250 : 0}ms"
		/>
	{/each}
</svg>
