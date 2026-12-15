<!-- Tile illustration (phases): two tables, then an empty junction table appears between them; each new junction
	row wires one row on the left to one row on the right, so a row ends up with several partners (many-to-many). -->
<script lang="ts">
	import { ART_H, ART_W, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	// junction row k links left row a with right row b
	const LINKS: [number, number][] = [
		[0, 0],
		[0, 1],
		[2, 1],
		[1, 2]
	];
	const J = 97;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="8" y="12" width="46" height="14" rx="3" />
	<rect class="fill c2" x="184" y="12" width="46" height="14" rx="3" />
	{#each range(3) as r (r)}
		<rect
			class="t cell"
			class:hot={LINKS.some(([a], k) => a === r && p >= k + 2)}
			x="8"
			y={ry(12, r)}
			width="46"
			height="14"
			rx="2"
		/>
		<rect
			class="t cell c2"
			class:hot={LINKS.some(([, b], k) => b === r && p >= k + 2)}
			x="184"
			y={ry(12, r)}
			width="46"
			height="14"
			rx="2"
		/>
	{/each}
	<g class="t c3" style:opacity={p >= 1 ? 1 : 0} style:transform={p >= 1 ? 'none' : tr(0, 10)}>
		<rect class="fill" x={J} y="12" width="46" height="14" rx="3" />
		{#each range(4) as r (r)}
			<rect class="null" x={J} y={ry(12, r)} width="22" height="14" rx="2" />
			<rect class="null" x={J + 24} y={ry(12, r)} width="22" height="14" rx="2" />
		{/each}
	</g>
	{#each LINKS as [a, b], k (k)}
		<g
			class="t c3 oc"
			style:opacity={p >= k + 2 ? 1 : 0}
			style:transform={p >= k + 2 ? 'none' : 'scale(0.4)'}
		>
			<rect class="soft" x={J} y={ry(12, k)} width="22" height="14" rx="2" />
			<rect class="soft" x={J + 24} y={ry(12, k)} width="22" height="14" rx="2" />
		</g>
		<path
			class="t line wire"
			style="stroke-width: 1.5"
			d="M56,{ry(12, a) + 7}L{J - 2},{ry(12, k) + 7}"
			pathLength="1"
			style:stroke-dashoffset={p >= k + 2 ? 0 : 1}
		/>
		<path
			class="t line c2 wire"
			style="stroke-width: 1.5"
			d="M{J + 48},{ry(12, k) + 7}L182,{ry(12, b) + 7}"
			pathLength="1"
			style:stroke-dashoffset={p >= k + 2 ? 0 : 1}
			style:transition-delay="{p >= k + 2 ? 250 : 0}ms"
		/>
	{/each}
</svg>
