<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): two overlapping result sets. The rows in
	both light up, INTERSECT keeps only those, then EXCEPT keeps only the rows of the left set that the right
	one lacks. At rest both outcomes are colour-coded: green for in both, orange for only on the left.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const Y = [40, 56, 72];
	const SHARED = [48, 64];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="t c1">
		<circle class="soft" cx="92" cy="52" r="40" />
		<circle class="line" cx="92" cy="52" r="40" />
	</g>
	<g class="t c2" style:opacity={p >= 2 && p <= 3 ? 0.3 : 1}>
		<circle class="soft" cx="148" cy="52" r="40" />
		<circle class="line" cx="148" cy="52" r="40" />
	</g>
	<!-- only on the left -->
	{#each range(3) as i (i)}
		<rect
			class="t cell"
			class:hot={p >= 3 && p !== 2}
			style:opacity={p === 2 ? 0.15 : 1}
			style:transition-delay="{i * 60}ms"
			x="58"
			y={Y[i] - 6}
			width="22"
			height="8"
			rx="2"
		/>
	{/each}
	<!-- only on the right -->
	{#each range(3) as i (i)}
		<g class="c2">
			<rect
				class="t cell"
				style:opacity={p >= 2 && p <= 3 ? 0.15 : 1}
				x="160"
				y={Y[i] - 6}
				width="22"
				height="8"
				rx="2"
			/>
		</g>
	{/each}
	<!-- in both -->
	{#each range(2) as i (i)}
		<rect
			class="t cell oc"
			class:ok={p >= 1 && p !== 3}
			class:no={p === 3}
			style:opacity={p === 3 ? 0.3 : 1}
			style:transform="scale({p === 1 ? 1.25 : 1})"
			style:transition-delay="{i * 100}ms"
			x="110"
			y={SHARED[i] - 6}
			width="20"
			height="8"
			rx="2"
		/>
	{/each}
	<text class="t label" x="120" y="114" text-anchor="middle" style:opacity={p === 2 ? 1 : 0}>
		INTERSECT
	</text>
	<text class="t label" x="120" y="114" text-anchor="middle" style:opacity={p === 3 ? 1 : 0}>
		EXCEPT
	</text>
</svg>
