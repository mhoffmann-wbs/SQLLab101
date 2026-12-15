<!-- Tile illustration (phases): a child table and a parent table. The child's key column lights up, wires link
	each child row to its parent row, a new child row pointing at a parent that does not exist is refused (red,
	fades away); the valid links stay. -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const PARENT = [1, 0, 2];
	const y3 = ry(12, 3);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="20" y="12" width="71" height="14" rx="3" />
	<rect class="fill c2" x="150" y="12" width="71" height="14" rx="3" />
	{#each range(4) as r (r)}
		{#each range(2) as c (c)}
			<rect
				class="t cell"
				class:hot={c === 1 && p >= 1 && r < 3}
				x={cx(20, c, 34)}
				y={ry(12, r)}
				width="34"
				height="14"
				rx="2"
				style:opacity={r === 3 && (p < 3 || p >= 5) ? 0 : 1}
				style:transform={r === 3 && p < 3 ? tr(0, 14) : 'none'}
			/>
		{/each}
		<g class="c2">
			{#each range(2) as c (c)}
				<rect
					class="t cell"
					class:ok={c === 0 && p >= 2 && PARENT.includes(r)}
					x={cx(150, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
	{#each PARENT as b, a (a)}
		<path
			class="t line wire"
			style="stroke-width: 1.5"
			d="M93,{ry(12, a) + 7}L148,{ry(12, b) + 7}"
			pathLength="1"
			style:stroke-dashoffset={p >= 2 ? 0 : 1}
			style:transition-delay="{p >= 2 ? a * 150 : 0}ms"
		/>
	{/each}
	<!-- the refused row points at a parent row that is not there -->
	<rect
		class="t ghost bad"
		x="150"
		y={ry(12, 4)}
		width="71"
		height="14"
		rx="2"
		style:opacity={p >= 3 && p < 5 ? 1 : 0}
	/>
	<path
		class="t line bad wire"
		style="stroke-width: 1.5"
		d="M93,{y3 + 7}L148,{ry(12, 4) + 7}"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 && p < 5 ? 0 : 1}
		style:opacity={p >= 3 && p < 5 ? 1 : 0}
	/>
	<g class="bad t" style:opacity={p === 4 ? 1 : 0}>
		<rect class="no" x="20" y={y3} width="71" height="14" rx="2" />
	</g>
</svg>
