<!--
	Tile illustration, 5 phases: three empty column headers; a number column fills with short right-aligned
	cells; a text column with cells of any length; a date column with day/month pips; each header then
	names its type (INT, TEXT, DATE).
-->
<script lang="ts">
	import { ART_H, ART_W, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const TEXT_W = [62, 48, 56, 40];
	const NAMES = ['INT', 'TEXT', 'DATE'];
	const HEADS = [
		{ x: 30, w: 50 },
		{ x: 86, w: 70 },
		{ x: 162, w: 48 }
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	{#each HEADS as h, c (c)}
		<rect class="fill c{c + 1}" x={h.x} y="22" width={h.w} height="14" rx="3" />
		<text
			class="t label"
			x={h.x + h.w / 2}
			y="17"
			text-anchor="middle"
			style:opacity={p >= 4 ? 1 : 0}
			style:transform={tr(0, p >= 4 ? 0 : 4)}
			style:transition-delay="{c * 120}ms"
		>
			{NAMES[c]}
		</text>
	{/each}
	{#each range(4) as r (r)}
		{@const y = 39 + r * 17}
		<g class="c1">
			<rect
				class="t soft oc"
				x="56"
				{y}
				width="24"
				height="14"
				rx="3"
				style:opacity={p >= 1 ? 1 : 0}
				style:transform={p >= 1 ? 'none' : 'scale(0.4)'}
				style:transition-delay="{r * 80}ms"
			/>
		</g>
		<g class="c2">
			<rect
				class="t soft ox"
				x="86"
				{y}
				width={TEXT_W[r]}
				height="14"
				rx="3"
				style:opacity={p >= 2 ? 1 : 0}
				style:transform={p >= 2 ? 'none' : 'scaleX(0.1)'}
				style:transition-delay="{r * 80}ms"
			/>
		</g>
		<g
			class="t c3"
			style:opacity={p >= 3 ? 1 : 0}
			style:transform={tr(p >= 3 ? 0 : 10)}
			style:transition-delay="{r * 80}ms"
		>
			<rect class="soft" x="162" {y} width="48" height="14" rx="3" />
			<rect class="fill" x="170" y={y + 5} width="5" height="4" rx="1" />
			<rect class="fill" x="180" y={y + 5} width="5" height="4" rx="1" />
		</g>
	{/each}
</svg>
