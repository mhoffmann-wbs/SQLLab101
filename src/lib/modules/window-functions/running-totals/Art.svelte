<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): a column of values, then ORDER BY
	in OVER turns it into a running total (the bars grow cumulatively), and finally a frame of three rows
	slides down the column and feeds one moving-average cell at a time.
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const V = [12, 18, 10, 24, 14];
	const RUN = [9, 24, 32, 51, 62];
	const AVG = [0, 0, 13, 17, 16];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="16" y="12" width="60" height="14" rx="3" />
	<rect
		class="t fill c2"
		x="92"
		y="12"
		width="62"
		height="14"
		rx="3"
		style:opacity={p >= 1 ? 1 : 0}
	/>
	<rect
		class="t fill c3"
		x="170"
		y="12"
		width="60"
		height="14"
		rx="3"
		style:opacity={p >= 2 ? 1 : 0}
	/>
	<rect
		class="t soft c3 otop"
		x="12"
		y={ry(12, 0) - 3}
		width="68"
		height="48"
		rx="5"
		style:opacity={p >= 2 ? 1 : 0}
		style:transform={tr(0, p >= 2 ? (p - 2) * P : 0)}
	/>
	{#each range(5) as r (r)}
		<rect class="cell" x="16" y={ry(12, r)} width="60" height="14" rx="2" />
		<rect class="fill" x="18" y={ry(12, r) + 4} width={V[r] * 2} height="6" rx="2" opacity="0.7" />
		<g class="c2">
			<rect class="cell" x="92" y={ry(12, r)} width="62" height="14" rx="2" />
			<rect
				class="t fill ox"
				x="92"
				y={ry(12, r)}
				width={RUN[r]}
				height="14"
				rx="2"
				opacity="0.75"
				style:opacity={p >= 1 ? 0.75 : 0}
				style:transform={p >= 1 ? 'none' : 'scaleX(0.05)'}
				style:transition-delay="{r * 70}ms"
			/>
		</g>
		<g class="c3">
			<rect class="null" x="170" y={ry(12, r)} width="60" height="14" rx="2" />
			{#if r >= 2}
				<rect
					class="t fill oc"
					x="170"
					y={ry(12, r)}
					width={AVG[r] * 3.4}
					height="14"
					rx="2"
					opacity="0.75"
					style:opacity={p >= r ? 0.75 : 0}
					style:transform={p >= r ? 'none' : 'scale(0.2)'}
				/>
			{/if}
		</g>
	{/each}
</svg>
