<!-- Tile illustration (phases): BEGIN opens a dashed frame; three statements pile up inside (orange, pending) while
	the table stays untouched; COMMIT turns the frame solid green, and all three changes land in the table at once. -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const CHANGED = [0, 2, 3];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="t frame" class:committed={p >= 4} x="14" y="22" width="84" height="84" rx="6" />
	<text class="t label" x="20" y="16" style:opacity={p < 4 ? 1 : 0}>BEGIN</text>
	<text class="t label" x="20" y="16" style:opacity={p >= 4 ? 1 : 0}>COMMIT</text>
	{#each range(3) as i (i)}
		<rect
			class="t oc"
			class:pending={p < 5}
			class:ok={p >= 5}
			x="24"
			y={36 + i * 22}
			width={64 - i * 10}
			height="12"
			rx="3"
			style:opacity={p > i ? 1 : 0}
			style:transform={p > i ? 'none' : 'scale(0.3)'}
		/>
	{/each}
	<path
		class="t line c3 wire"
		d="M102,64H128M122,59L128,64L122,69"
		pathLength="1"
		style:stroke-dashoffset={p >= 4 ? 0 : 1}
	/>
	<rect class="fill" x="138" y="12" width="87" height="14" rx="3" />
	{#each range(5) as r (r)}
		{#each range(3) as c (c)}
			<rect
				class="t cell"
				class:ok={CHANGED.includes(r) && p >= 5}
				x={cx(138, c, 27)}
				y={ry(12, r)}
				width="27"
				height="14"
				rx="2"
				style:transition-delay="{p >= 5 ? r * 60 : 0}ms"
			/>
		{/each}
	{/each}
</svg>

<style>
	.pending {
		fill: color-mix(in srgb, var(--series-2) 35%, transparent);
	}
	.frame {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.5;
		stroke-dasharray: 4 4;
	}
	.frame.committed {
		stroke: var(--series-3);
		stroke-width: 2.5;
		stroke-dasharray: none;
	}
</style>
