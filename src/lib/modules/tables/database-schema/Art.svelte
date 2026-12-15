<!--
	Tile illustration, 5 phases: one small table; a second table slides in; the key cell in the first and
	the matching column in the second light up; a line is drawn from the key to each row that uses it;
	the linked rows light up in both tables.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const LINKED = [0, 2];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="14" y="20" width="63" height="14" rx="3" />
	{#each range(3) as r (r)}
		{#each range(2) as c (c)}
			<rect
				class="t cell"
				class:hot={r === 1 && c === 0 && p >= 2}
				class:ok={r === 1 && p >= 4}
				x={cx(14, c, 30)}
				y={ry(20, r)}
				width="30"
				height="14"
				rx="2"
			/>
		{/each}
	{/each}
	<g class="t c4" style:opacity={p >= 1 ? 1 : 0} style:transform={tr(p >= 1 ? 0 : 30)}>
		<rect class="fill" x="130" y="20" width="96" height="14" rx="3" />
		{#each range(4) as r (r)}
			{#each range(3) as c (c)}
				<rect
					class="t cell"
					class:hot={c === 0 && p >= 2}
					class:ok={LINKED.includes(r) && p >= 4}
					x={cx(130, c, 30)}
					y={ry(20, r)}
					width="30"
					height="14"
					rx="2"
				/>
			{/each}
		{/each}
	</g>
	{#each LINKED as r, k (r)}
		<path
			class="t line c2 wire"
			d="M77,61C105,61 102,{ry(20, r) + 7} 130,{ry(20, r) + 7}"
			pathLength="1"
			style="stroke-width: 1.8"
			style:stroke-dashoffset={p >= 3 ? 0 : 1}
			style:transition-delay="{k * 200}ms"
		/>
	{/each}
	<circle
		class="t dot c2 oc"
		cx="77"
		cy="61"
		r="3.5"
		style:opacity={p >= 3 ? 1 : 0}
		style:transform={p >= 3 ? 'none' : 'scale(0)'}
	/>
</svg>
