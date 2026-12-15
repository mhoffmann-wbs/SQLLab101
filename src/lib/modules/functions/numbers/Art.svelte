<!--
	Tile illustration, a story in 5 phases (ArtPhases): four decimal values sit on a number line, grow into
	dots, a dashed link measures the way to the nearest whole number (ROUND), the dots snap onto the
	ticks and turn green. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	const step = 48;
	const x0 = 36;
	// Offset (px) of each decimal value from the whole number it rounds to.
	const dots = [
		{ whole: 0, off: 14, c: 'c1' },
		{ whole: 1, off: -16, c: 'c2' },
		{ whole: 2, off: 11, c: 'c1' },
		{ whole: 3, off: -9, c: 'c2' }
	];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<line class="axis" x1="20" y1="70" x2="220" y2="70" />
	{#each dots as d (d.whole)}
		{@const tx = x0 + d.whole * step}
		<line class="axis" x1={tx} y1="60" x2={tx} y2="80" />
		<path
			class="t line c2 wire"
			d="M{tx + d.off},70L{tx},70"
			pathLength="1"
			style:stroke-dashoffset={p === 2 ? 0 : 1}
			style:opacity={p === 2 ? 1 : 0}
		/>
		<g
			class="t {d.c}"
			style:transform={tr(p >= 3 ? 0 : d.off, 0)}
			style:transition-delay="{p === 3 ? d.whole * 90 : 0}ms"
		>
			<circle
				class="t dot oc"
				class:ok={p >= 4}
				cx={tx}
				cy="70"
				r="7"
				style:opacity={p >= 1 ? 1 : 0.35}
				style:transform={p >= 1 ? 'none' : 'scale(0.55)'}
				style:transition-delay="{p === 1 ? d.whole * 80 : 0}ms"
			/>
		</g>
	{/each}
</svg>
