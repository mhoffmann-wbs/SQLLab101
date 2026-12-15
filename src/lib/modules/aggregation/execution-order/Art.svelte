<!--
	Tile illustration, a story in 6 phases (ArtPhases): six clause bars stand in the order they are
	written (SELECT first). SQL runs them in another order: FROM and WHERE light up, then GROUP BY and
	HAVING, then SELECT, then ORDER BY, each turning green once done. Finally the bars reorder into the
	order they ran in and numbered dots appear. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);

	// written order: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY
	const widths = [140, 100, 120, 130, 110, 90];
	// position when sorted by execution order, and the phase each bar runs in
	const RUN = [4, 0, 1, 2, 3, 5];
	const RUNS_IN = [3, 1, 1, 2, 2, 4];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each range(6) as i (i)}
		<rect
			class="t cell"
			class:hot={p === RUNS_IN[i]}
			class:ok={p > RUNS_IN[i]}
			x="30"
			y={14 + i * 16}
			width={widths[i]}
			height="12"
			rx="2"
			style:transform={tr(0, p >= 5 ? (RUN[i] - i) * 16 : 0)}
			style:transition-delay="{p === 5 ? RUN[i] * 40 : 0}ms"
		/>
	{/each}
	<path
		class="t line c3 wire"
		d="M200,18V100"
		pathLength="1"
		style:stroke-dashoffset={p >= 5 ? 0 : 1}
	/>
	{#each range(6) as k (k)}
		<circle
			class="t dot c3 oc"
			cx="212"
			cy={20 + k * 16}
			r="5"
			style:opacity={p >= 5 ? 1 : 0}
			style:transform={p >= 5 ? 'none' : 'scale(0)'}
			style:transition-delay="{p === 5 ? 250 + k * 70 : 0}ms"
		/>
	{/each}
</svg>
