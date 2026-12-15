<!--
	Tile illustration, a story in 5 phases (ArtPhases): two tables; the ON condition links matching keys
	one after the other (orange); the rows without a partner are marked red; they drop out and the
	matched pairs slide together into one joined table (green). At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	// left row → right row
	const MATCH: [number, number][] = [
		[0, 1],
		[1, 0],
		[3, 2]
	];
	const matchOf = (side: 0 | 1, row: number) => MATCH.findIndex((m) => m[side] === row);
	// the phase in which pair k is linked
	const linkedAt = (k: number) => (k === 0 ? 1 : 2);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="14" y="12" width="63" height="14" rx="3" />
	{#each range(5) as r (r)}
		{@const k = matchOf(0, r)}
		<g
			class="t"
			style:opacity={p >= 4 && k < 0 ? 0 : 1}
			style:transform={tr(0, p >= 4 && k >= 0 ? (k - r) * P : 0)}
		>
			<rect
				class="t cell"
				class:no={k < 0 && p >= 3}
				class:hot={k >= 0 && p >= linkedAt(k)}
				class:ok={k >= 0 && p >= 4}
				x="14"
				y={ry(12, r)}
				width="30"
				height="14"
				rx="2"
			/>
			<rect
				class="t cell"
				class:no={k < 0 && p >= 3}
				class:hot={k >= 0 && p >= linkedAt(k)}
				class:ok={k >= 0 && p >= 4}
				x="47"
				y={ry(12, r)}
				width="30"
				height="14"
				rx="2"
			/>
		</g>
	{/each}
	{#each MATCH as [a, b], k (k)}
		<path
			class="t line c2 wire"
			d="M80,{36 + a * P}L147,{36 + b * P}"
			pathLength="1"
			style:stroke-dashoffset={p >= linkedAt(k) ? 0 : 1}
			style:opacity={p >= 4 ? 0 : 1}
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
			style:transform={tr(p >= 4 ? -70 : 0)}
		/>
		{#each range(4) as r (r)}
			{@const k = matchOf(1, r)}
			<g
				class="t"
				style:opacity={p >= 4 && k < 0 ? 0 : 1}
				style:transform={tr(p >= 4 && k >= 0 ? -70 : 0, p >= 4 && k >= 0 ? (k - r) * P : 0)}
			>
				{#each [150, 183] as x (x)}
					<rect
						class="t cell"
						class:no={k < 0 && p >= 3}
						class:hot={k >= 0 && p >= linkedAt(k)}
						class:ok={k >= 0 && p >= 4}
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
</svg>
