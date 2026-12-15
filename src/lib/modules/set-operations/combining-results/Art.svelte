<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): two small tables are stacked into one
	result, ORDER BY re-sorts the whole combined result by its bar length, LIMIT draws a line under the
	third row, and the fourth row is dropped.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const FROM = [10, 27, 72, 89];
	const V = [30, 16, 22, 34];
	const SORTED = [1, 3, 2, 0];
	const slotY = (s: number) => 20 + s * P;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="guide" x="140" y="8" width="88" height="86" rx="6" />
	<text class="t label" x="184" y="112" text-anchor="middle" style:opacity={p >= 2 ? 1 : 0}>
		ORDER BY
	</text>
	{#each range(4) as i (i)}
		{@const s = p >= 2 ? SORTED[i] : i}
		{@const moved = p >= 1}
		<g
			class="t {i < 2 ? 'c1' : 'c2'}"
			style:transform={tr(moved ? 138 : 0, moved ? slotY(s) - FROM[i] : 0)}
			style:opacity={i === 1 && p >= 4 ? 0 : 1}
			style:transition-delay="{moved ? (i % 2) * 80 : 0}ms"
		>
			<rect
				class="t cell"
				class:no={i === 1 && p >= 3}
				x="14"
				y={FROM[i]}
				width="34"
				height="14"
				rx="2"
			/>
			<rect
				class="t cell"
				class:hot={p === 2}
				class:no={i === 1 && p >= 3}
				x="51"
				y={FROM[i]}
				width={V[i]}
				height="14"
				rx="2"
			/>
		</g>
	{/each}
	<path
		class="t line bad wire"
		d="M146,{slotY(3) - 2}H222"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 ? 0 : 1}
	/>
	<text class="t label" x="222" y={slotY(3) + 12} text-anchor="end" style:opacity={p >= 3 ? 1 : 0}>
		LIMIT
	</text>
</svg>
