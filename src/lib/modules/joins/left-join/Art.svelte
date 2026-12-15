<!--
	Tile illustration, a story in 5 phases (ArtPhases): two tables; matching keys are linked (orange);
	the left row without a partner is marked red; a dashed NULL row appears for it; the right table slides
	beside the left one and every left row, the lonely one included, is kept (green). At rest: the
	finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	// left row → right row; left row 3 has no partner
	const MATCH: [number, number][] = [
		[0, 1],
		[1, 0],
		[2, 2]
	];
	const matchOf = (side: 0 | 1, row: number) => MATCH.findIndex((m) => m[side] === row);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="14" y="12" width="63" height="14" rx="3" />
	{#each range(4) as r (r)}
		{@const k = matchOf(0, r)}
		{#each [14, 47] as x (x)}
			<rect
				class="t cell"
				class:hot={k >= 0 && p >= 1}
				class:no={k < 0 && p === 2}
				class:ok={p >= 3 && (k < 0 || p >= 4)}
				{x}
				y={ry(12, r)}
				width="30"
				height="14"
				rx="2"
			/>
		{/each}
	{/each}
	{#each MATCH as [a, b], k (k)}
		<path
			class="t line c2 wire"
			d="M80,{36 + a * P}L147,{36 + b * P}"
			pathLength="1"
			style:stroke-dashoffset={p >= 1 ? 0 : 1}
			style:opacity={p >= 4 ? 0 : 1}
			style:transition-delay="{p === 1 ? k * 130 : 0}ms"
		/>
	{/each}
	<path class="t guide" d="M80,87L147,87" style:opacity={p === 2 || p === 3 ? 1 : 0} />
	<g class="c2">
		<rect
			class="t fill"
			x="150"
			y="12"
			width="63"
			height="14"
			rx="3"
			style:transform={tr(p >= 4 ? -70 : 0)}
		/>
		{#each range(3) as r (r)}
			{@const k = matchOf(1, r)}
			<g class="t" style:transform={tr(p >= 4 ? -70 : 0, p >= 4 ? (MATCH[k][0] - r) * P : 0)}>
				{#each [150, 183] as x (x)}
					<rect
						class="t cell"
						class:hot={p >= 1 && p < 4}
						class:ok={p >= 4}
						{x}
						y={ry(12, r)}
						width="30"
						height="14"
						rx="2"
					/>
				{/each}
			</g>
		{/each}
		<g class="t" style:transform={tr(p >= 4 ? -70 : 0)}>
			{#each [150, 183] as x (x)}
				<rect
					class="t null oc"
					{x}
					y={ry(12, 3)}
					width="30"
					height="14"
					rx="2"
					style:opacity={p >= 3 ? 1 : 0}
					style:transform={p >= 3 ? 'none' : 'scale(0.3)'}
				/>
			{/each}
		</g>
	</g>
</svg>
