<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): a table of values gets a LAG column.
	One row after the other reaches up to the row above it and copies its value (the first row has no
	neighbour and stays NULL); at the end a difference column shows whether each value went up or down.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const V = [30, 44, 36, 50, 20];
	const diff = (r: number) => V[r] - V[r - 1];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="30" y="12" width="24" height="14" rx="3" />
	<rect class="fill" x="57" y="12" width="54" height="14" rx="3" />
	<rect class="fill c2" x="122" y="12" width="54" height="14" rx="3" />
	<rect
		class="t fill c3"
		x="187"
		y="12"
		width="36"
		height="14"
		rx="3"
		style:opacity={p >= 5 ? 1 : 0}
	/>
	{#each range(5) as r (r)}
		{@const live = p === r || p === r + 1}
		<rect class="cell" x="30" y={ry(12, r)} width="24" height="14" rx="2" />
		<rect
			class="t cell"
			class:hot={p >= 1 && p <= 4 && (r === p || r === p - 1)}
			x="57"
			y={ry(12, r)}
			width="54"
			height="14"
			rx="2"
		/>
		<rect
			class="fill"
			x="57"
			y={ry(12, r) + 4}
			width={V[r] * 0.9}
			height="6"
			rx="2"
			opacity="0.7"
		/>
		<!-- the LAG cell: empty (NULL) until its row has looked up -->
		<rect class="null" x="122" y={ry(12, r)} width="54" height="14" rx="2" />
		{#if r >= 1}
			<rect
				class="t cell c2 ox"
				class:hot={live && p === r}
				x="122"
				y={ry(12, r)}
				width="54"
				height="14"
				rx="2"
				style:opacity={p >= r ? 1 : 0}
				style:transform={p >= r ? 'none' : 'scaleX(0.2)'}
			/>
			<rect
				class="t fill c2 ox"
				x="122"
				y={ry(12, r) + 4}
				width={V[r - 1] * 0.9}
				height="6"
				rx="2"
				opacity="0.7"
				style:opacity={p >= r ? 0.7 : 0}
				style:transform={p >= r ? 'none' : 'scaleX(0.2)'}
			/>
			<rect
				class="t oc"
				class:ok={diff(r) > 0}
				class:no={diff(r) < 0}
				x="187"
				y={ry(12, r)}
				width={Math.abs(diff(r)) * 0.9 + 4}
				height="14"
				rx="2"
				style:opacity={p >= 5 ? 1 : 0}
				style:transform={p >= 5 ? 'none' : 'scale(0.3)'}
				style:transition-delay="{r * 70}ms"
			/>
			<path
				class="t line c2 wire"
				d="M30,{ry(12, r) + 7}C12,{ry(12, r) + 7} 12,{ry(12, r - 1) + 7} 30,{ry(12, r - 1) + 7}"
				pathLength="1"
				style:stroke-dashoffset={p >= r ? 0 : 1}
			/>
		{/if}
	{/each}
</svg>
