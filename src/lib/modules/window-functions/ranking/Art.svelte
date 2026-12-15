<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): rows with a score (bar length) are
	sorted, then three columns of bars appear one after another: ROW_NUMBER (1 2 3 4 5), RANK (the tie
	shares a number and a gap follows) and DENSE_RANK (the tie shares a number, no gap).
-->
<script lang="ts">
	import { ART_H, ART_W, P, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	// score bar of each row as given, and its place once sorted (descending)
	const SCORE = [40, 70, 55, 70, 25];
	const SLOT = [3, 0, 2, 1, 4];
	const RANKS = [
		[1, 2, 3, 4, 5],
		[1, 1, 3, 4, 5],
		[1, 1, 2, 3, 4]
	];
	const X = [140, 169, 198];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="14" y="12" width="117" height="14" rx="3" />
	{#each range(5) as r (r)}
		{@const tie = SCORE[r] === 70}
		<g
			class="t"
			style:transform={tr(0, p >= 1 ? (SLOT[r] - r) * P : 0)}
			style:transition-delay="{r * 50}ms"
		>
			<rect class="cell" x="14" y={ry(12, r)} width="34" height="14" rx="2" />
			<rect
				class="t cell"
				class:hot={tie && p >= 3}
				x="51"
				y={ry(12, r)}
				width="80"
				height="14"
				rx="2"
			/>
			<rect
				class="fill"
				x="53"
				y={ry(12, r) + 4}
				width={SCORE[r] * 1.0}
				height="6"
				rx="2"
				opacity="0.7"
			/>
		</g>
	{/each}
	{#each range(3) as k (k)}
		<g class="c{k + 2}">
			<rect
				class="t fill oc"
				x={X[k]}
				y="12"
				width="26"
				height="14"
				rx="3"
				style:opacity={p > k + 1 ? 1 : 0}
				style:transform={p > k + 1 ? 'none' : 'scale(0.3)'}
			/>
			{#each range(5) as s (s)}
				<rect
					class="t cell ox"
					x={X[k]}
					y={ry(12, s)}
					width="26"
					height="14"
					rx="2"
					style:opacity={p > k + 1 ? 1 : 0}
					style:transition-delay="{s * 50}ms"
				/>
				<rect
					class="t fill ox"
					x={X[k] + 2}
					y={ry(12, s) + 4}
					width={RANKS[k][s] * 4.4}
					height="6"
					rx="2"
					opacity="0.8"
					style:opacity={p > k + 1 ? 0.8 : 0}
					style:transform={p > k + 1 ? 'none' : 'scaleX(0.1)'}
					style:transition-delay="{s * 50}ms"
				/>
			{/each}
		</g>
	{/each}
</svg>
