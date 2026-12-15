<!--
	Tile illustration, a story in 5 phases (ArtPhases): one table; a copy of it slides out (the same table
	under a second alias); CROSS JOIN links every row with every row (16 thin lines); the ON condition keeps
	three pairs, a row and the row it refers to (orange); the other lines vanish and the kept pairs turn
	green. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	// row → the row it refers to (e.g. employee → manager)
	const REF: [number, number][] = [
		[1, 0],
		[2, 0],
		[3, 1]
	];
	const isRef = (a: number, b: number) => REF.some(([x, y]) => x === a && y === b);
	const line = (a: number, b: number) => `M86,${36 + a * P}L154,${36 + b * P}`;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="20" y="12" width="63" height="14" rx="3" />
	{#each range(4) as r (r)}
		{#each [20, 53] as x (x)}
			<rect
				class="t cell"
				class:hot={REF.some(([a]) => a === r) && p >= 3}
				class:ok={REF.some(([a]) => a === r) && p >= 4}
				{x}
				y={ry(12, r)}
				width="30"
				height="14"
				rx="2"
			/>
		{/each}
	{/each}
	{#each range(4) as a (a)}
		{#each range(4) as b (b)}
			<path
				class="t line wire"
				d={line(a, b)}
				pathLength="1"
				style="stroke-width: 1"
				style:stroke-dashoffset={p >= 2 ? 0 : 1}
				style:opacity={p < 2 ? 1 : p === 2 ? 0.5 : isRef(a, b) ? 0 : p === 3 ? 0.1 : 0}
				style:transition-delay="{p === 2 ? (a * 4 + b) * 30 : 0}ms"
			/>
		{/each}
	{/each}
	{#each REF as [a, b], k (k)}
		<path
			class="t line c2 wire"
			d={line(a, b)}
			pathLength="1"
			style:stroke-dashoffset={p >= 3 ? 0 : 1}
			style:transition-delay="{p === 3 ? k * 120 : 0}ms"
		/>
	{/each}
	<g class="c7 t" style:opacity={p >= 1 ? 1 : 0} style:transform={tr(p >= 1 ? 0 : -137)}>
		<rect class="fill" x="157" y="12" width="63" height="14" rx="3" />
		{#each range(4) as r (r)}
			{#each [157, 190] as x (x)}
				<rect
					class="t cell"
					class:hot={REF.some(([, b]) => b === r) && p >= 3}
					class:ok={REF.some(([, b]) => b === r) && p >= 4}
					{x}
					y={ry(12, r)}
					width="30"
					height="14"
					rx="2"
				/>
			{/each}
		{/each}
	</g>
</svg>
