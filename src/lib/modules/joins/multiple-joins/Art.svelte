<!--
	Tile illustration, a story in 5 phases (ArtPhases): three tables in a chain. First the left and the
	middle table are joined (links, then they slide together and the rows without a partner drop out),
	then the right table is joined to that result the same way. At rest: one wide joined table.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	// rows of A and B that join, and the B row → C row links
	const AB: [number, number][] = [
		[0, 0],
		[2, 2]
	];
	const BC: [number, number][] = [
		[0, 1],
		[2, 2]
	];
	// final row of each surviving B row (the joined table closes ranks)
	const final = (bRow: number) => BC.findIndex(([b]) => b === bRow);
	const inAB = (side: 0 | 1, r: number) => AB.some((m) => m[side] === r);
	const inBC = (side: 0 | 1, r: number) => BC.some((m) => m[side] === r);
	// vertical offset (px) at the end for a row of each table
	const dyA = (r: number) => (final(r) - r) * P;
	const dyC = (r: number) => (final(BC.find(([, c]) => c === r)![0]) - r) * P;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="c1">
		<rect
			class="t fill"
			x="10"
			y="12"
			width="39"
			height="14"
			rx="3"
			style:transform={tr(p >= 2 ? 48 : 0)}
		/>
		{#each range(4) as r (r)}
			{@const m = inAB(0, r)}
			<g
				class="t"
				style:opacity={p >= 2 && !m ? 0 : 1}
				style:transform={tr(p >= 2 ? 48 : 0, p >= 4 && m ? dyA(r) : 0)}
			>
				{#each [10, 31] as x (x)}
					<rect
						class="t cell"
						class:hot={m && p >= 1}
						class:ok={m && p >= 4}
						{x}
						y={ry(12, r)}
						width="18"
						height="14"
						rx="2"
					/>
				{/each}
			</g>
		{/each}
	</g>
	<g class="c2">
		<rect class="fill" x="100" y="12" width="39" height="14" rx="3" />
		{#each range(4) as r (r)}
			{@const m = inAB(1, r)}
			<g
				class="t"
				style:opacity={p >= 2 && !m ? 0 : 1}
				style:transform={tr(0, p >= 4 && m ? dyA(r) : 0)}
			>
				{#each [100, 121] as x (x)}
					<rect
						class="t cell"
						class:hot={(m && p >= 1) || (inBC(0, r) && p >= 3)}
						class:ok={m && inBC(0, r) && p >= 4}
						{x}
						y={ry(12, r)}
						width="18"
						height="14"
						rx="2"
					/>
				{/each}
			</g>
		{/each}
	</g>
	<g class="c3">
		<rect
			class="t fill"
			x="190"
			y="12"
			width="39"
			height="14"
			rx="3"
			style:transform={tr(p >= 4 ? -48 : 0)}
		/>
		{#each range(4) as r (r)}
			{@const m = inBC(1, r)}
			<g
				class="t"
				style:opacity={p >= 4 && !m ? 0 : 1}
				style:transform={tr(p >= 4 ? -48 : 0, p >= 4 && m ? dyC(r) : 0)}
			>
				{#each [190, 211] as x (x)}
					<rect
						class="t cell"
						class:hot={m && p >= 3}
						class:ok={m && p >= 4}
						{x}
						y={ry(12, r)}
						width="18"
						height="14"
						rx="2"
					/>
				{/each}
			</g>
		{/each}
	</g>
	{#each AB as [a, b], i (i)}
		<path
			class="t line c2 wire"
			d="M52,{36 + a * P}L98,{36 + b * P}"
			pathLength="1"
			style:stroke-dashoffset={p >= 1 ? 0 : 1}
			style:opacity={p >= 2 ? 0 : 1}
			style:transition-delay="{p === 1 ? i * 150 : 0}ms"
		/>
	{/each}
	{#each BC as [a, b], i (i)}
		<path
			class="t line c2 wire"
			d="M142,{36 + a * P}L188,{36 + b * P}"
			pathLength="1"
			style:stroke-dashoffset={p >= 3 ? 0 : 1}
			style:opacity={p >= 4 ? 0 : 1}
			style:transition-delay="{p === 3 ? i * 150 : 0}ms"
		/>
	{/each}
</svg>
