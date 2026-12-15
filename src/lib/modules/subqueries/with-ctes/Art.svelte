<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): the dashed WITH box is empty at first,
	then the named step fills with its table, the box lights up as a finished step, it feeds the main query
	and the main table is filtered.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const KEEP = [true, false, true, false];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="t step" class:on={p >= 2} x="12" y="8" width="88" height="86" rx="6" />
	<text class="t label" x="56" y="56" text-anchor="middle" style:opacity={p === 0 ? 1 : 0}>
		WITH
	</text>
	<g class="c2">
		<rect
			class="t fill oc"
			x="20"
			y="16"
			width="71"
			height="14"
			rx="3"
			style:opacity={p >= 1 ? 1 : 0}
			style:transform={p >= 1 ? 'none' : 'scale(0.3)'}
		/>
		{#each range(3) as r (r)}
			{#each range(2) as c (c)}
				<rect
					class="t cell"
					style:opacity={p >= 1 ? 1 : 0}
					style:transform="translate(0px, {p >= 1 ? 0 : -10}px)"
					style:transition-delay="{p >= 1 ? 120 + r * 90 + c * 40 : 0}ms"
					x={cx(20, c, 34)}
					y={ry(16, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		{/each}
	</g>
	<path
		class="t line wire"
		d="M104,50H146"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 ? 0 : 1}
	/>
	<rect class="fill" x="150" y="12" width="71" height="14" rx="3" />
	{#each range(4) as r (r)}
		<g class="t" style:opacity={p >= 4 && !KEEP[r] ? 0.18 : 1} style:transition-delay="{r * 60}ms">
			{#each range(2) as c (c)}
				<rect
					class="t cell"
					class:hot={p >= 4 && KEEP[r]}
					x={cx(150, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
</svg>

<style>
	.step {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.5;
		stroke-dasharray: 4 4;
	}
	.step.on {
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: none;
		fill: color-mix(in srgb, var(--series-2) 10%, transparent);
	}
</style>
