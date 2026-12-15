<!--
	Tile illustration, 5 phases: a table; the column the condition looks at lights up; a verdict (green or
	red) appears for each row in turn; the rows that fail fade out; the rows that pass move up together.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const KEEP = [true, false, true, true, false];
	const RANK = [0, 0, 1, 2, 0];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="24" y="12" width="145" height="14" rx="3" />
	{#each range(5) as r (r)}
		<g
			class="t"
			style:opacity={!KEEP[r] && p >= 3 ? (p >= 4 ? 0 : 0.2) : 1}
			style:transform={tr(0, p >= 4 && KEEP[r] ? (RANK[r] - r) * 17 : 0)}
		>
			{#each range(4) as c (c)}
				<rect
					class="t cell"
					class:hot={c === 2 && p >= 1 && p < 3}
					class:ok={p >= 3 && KEEP[r]}
					x={cx(24, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
			<rect
				class="t oc"
				class:ok={KEEP[r]}
				class:no={!KEEP[r]}
				x="184"
				y={ry(12, r)}
				width="26"
				height="14"
				rx="3"
				style:opacity={p >= 2 ? 1 : 0}
				style:transform={p >= 2 ? 'none' : 'scale(0.3)'}
				style:transition-delay="{p === 2 ? r * 110 : 0}ms"
			/>
		</g>
	{/each}
</svg>
