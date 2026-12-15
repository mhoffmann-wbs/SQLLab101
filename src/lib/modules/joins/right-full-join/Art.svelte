<!--
	Tile illustration, a story in 5 phases (ArtPhases): two tables; matching keys are linked (orange);
	the lonely rows on each side are marked red; the tables slide together (the left one one row down, so
	the matches line up); the empty places are filled with dashed NULL cells and every row is kept
	(green). At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	// left row → right row; left row 3 and right row 0 stay alone
	const MATCH: [number, number][] = [
		[0, 1],
		[1, 2],
		[2, 3]
	];
	const matched = (side: 0 | 1, row: number) => MATCH.some((m) => m[side] === row);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="t fill" x="14" y="12" width="63" height="14" rx="3" />
	{#each range(4) as r (r)}
		{@const m = matched(0, r)}
		<g class="t" style:transform={tr(0, p >= 3 ? P : 0)}>
			{#each [14, 47] as x (x)}
				<rect
					class="t cell"
					class:hot={m && p >= 1}
					class:no={!m && (p === 2 || p === 3)}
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
	{#each MATCH as [a, b], k (k)}
		<path
			class="t line c2 wire"
			d="M80,{36 + a * P}L147,{36 + b * P}"
			pathLength="1"
			style:stroke-dashoffset={p >= 1 ? 0 : 1}
			style:opacity={p >= 3 ? 0 : 1}
			style:transition-delay="{p === 1 ? k * 130 : 0}ms"
		/>
	{/each}
	<g class="c2">
		<rect
			class="t fill"
			x="150"
			y="12"
			width="63"
			height="14"
			rx="3"
			style:transform={tr(p >= 3 ? -70 : 0)}
		/>
		{#each range(4) as r (r)}
			{@const m = matched(1, r)}
			<g class="t" style:transform={tr(p >= 3 ? -70 : 0)}>
				{#each [150, 183] as x (x)}
					<rect
						class="t cell"
						class:hot={m && p >= 1}
						class:no={!m && (p === 2 || p === 3)}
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
	</g>
	<!-- the NULL cells that fill the empty places once the tables sit side by side -->
	{#each [[14, 47, 0], [80, 113, 4]] as [x1, x2, r] (r)}
		{#each [x1, x2] as x (x)}
			<rect
				class="t null oc"
				{x}
				y={ry(12, r)}
				width="30"
				height="14"
				rx="2"
				style:opacity={p >= 4 ? 1 : 0}
				style:transform={p >= 4 ? 'none' : 'scale(0.3)'}
			/>
		{/each}
	{/each}
</svg>
