<!--
	Tile illustration, a story in 5 phases (ArtPhases): one value meets three WHEN branches. The first
	condition fails (red), the second is TRUE (green) and its result is taken; the third is never looked
	at (fades). The result lands in the output cell. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	const ys = [22, 60, 98];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="10" y="52" width="36" height="16" rx="3" />
	{#each ys as y, i (i)}
		{@const fadeOut = (i === 0 && p >= 1) || (i === 2 && p >= 3)}
		<g class="t" style:opacity={fadeOut ? 0.22 : 1}>
			<path class="guide" d="M46,60C52,60 52,{y} 62,{y}" />
			<rect
				class="t cell"
				class:no={i === 0 && p >= 1}
				class:ok={i === 1 && p >= 2}
				x="62"
				y={y - 8}
				width="34"
				height="16"
				rx="3"
			/>
			<path class="axis" d="M96,{y}H120" />
			<rect
				class="t cell c2"
				class:ok={i === 1 && p >= 3}
				x="120"
				y={y - 8}
				width="60"
				height="16"
				rx="3"
			/>
		</g>
	{/each}
	<path
		class="t line c3 wire"
		d="M180,60H198"
		pathLength="1"
		style:stroke-dashoffset={p >= 4 ? 0 : 1}
	/>
	<rect
		class="t fill c3 oc"
		x="198"
		y="52"
		width="32"
		height="16"
		rx="3"
		style:opacity={p >= 4 ? 1 : 0}
		style:transform={p >= 4 ? 'none' : 'scale(0.3)'}
	/>
</svg>
