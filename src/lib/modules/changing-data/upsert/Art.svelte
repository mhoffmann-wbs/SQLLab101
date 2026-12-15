<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): two incoming rows. The first one's key
	already exists, so the conflict flashes red and the existing row is updated (orange) instead of failing.
	The second one has a new key and is added as a new row (green).
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="110" y="12" width="114" height="14" rx="3" />
	{#each range(4) as r (r)}
		{#each range(3) as c (c)}
			<rect
				class="t cell"
				class:no={r === 1 && c === 0 && p === 1}
				class:hot={r === 1 && p >= 2 && !(c === 0 && p === 1)}
				x={cx(110, c, 36)}
				y={ry(12, r)}
				width="36"
				height="14"
				rx="2"
			/>
		{/each}
	{/each}
	{#each range(3) as c (c)}
		<rect
			class="t ok oc"
			x={cx(110, c, 36)}
			y={ry(12, 4)}
			width="36"
			height="14"
			rx="2"
			style:opacity={p >= 4 ? 1 : 0}
			style:transform={p >= 4 ? 'none' : 'scale(0.3)'}
			style:transition-delay="{c * 60}ms"
		/>
	{/each}
	<g class="c2">
		<rect
			class="fill t oc"
			x="12"
			y={ry(12, 1)}
			width="30"
			height="14"
			rx="2"
			style:opacity={p >= 3 ? 0.25 : 1}
		/>
		<rect
			class="fill t oc"
			x="12"
			y={ry(12, 4)}
			width="30"
			height="14"
			rx="2"
			style:opacity={p >= 5 ? 0.25 : p >= 3 ? 1 : 0.5}
		/>
	</g>
	<path
		class="t line c2 wire"
		d="M46,{ry(12, 1) + 7}H106"
		pathLength="1"
		style:stroke-dashoffset={p >= 1 ? 0 : 1}
		style:opacity={p >= 3 ? 0.3 : 1}
	/>
	<path
		class="t line c2 wire"
		d="M46,{ry(12, 4) + 7}H106"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 ? 0 : 1}
		style:opacity={p >= 5 ? 0.3 : 1}
	/>
</svg>
