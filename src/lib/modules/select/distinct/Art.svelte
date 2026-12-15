<!--
	Tile illustration, 5 phases: a table; each row's value gets a colour; the repeats of an earlier value
	are marked red; they shrink away; only one row per value is left, with dashed outlines where the
	repeats were.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	// value of each row (0 or 1) and whether it repeats an earlier one
	const V = [0, 1, 0, 0, 1];
	const DUP = V.map((v, r) => V.indexOf(v) < r);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="50" y="12" width="145" height="14" rx="3" />
	{#each range(5) as r (r)}
		<g
			class="t oc"
			style:opacity={DUP[r] ? (p >= 4 ? 0 : p >= 3 ? 0.25 : 1) : 1}
			style:transform={DUP[r] && p >= 3 ? 'scale(0.9)' : 'none'}
		>
			{#each range(4) as c (c)}
				<rect
					class="t cell"
					class:no={DUP[r] && p >= 2}
					x={cx(50, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
			<circle
				class="t dot oc"
				class:c2={V[r] === 1}
				class:c3={V[r] === 0}
				cx="67"
				cy={ry(12, r) + 7}
				r="4.5"
				style:opacity={p >= 1 ? 1 : 0}
				style:transform={p >= 1 ? 'none' : 'scale(0)'}
				style:transition-delay="{r * 70}ms"
			/>
		</g>
		{#if DUP[r]}
			<rect
				class="t ghost"
				x="50"
				y={ry(12, r)}
				width="145"
				height="14"
				rx="2"
				style:opacity={p >= 4 ? 1 : 0}
			/>
		{/if}
	{/each}
</svg>
