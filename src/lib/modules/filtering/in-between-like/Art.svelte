<!--
	Tile illustration, 5 phases: a table; three verdict strips on the right are filled one after the other
	(IN picks listed values, BETWEEN a range, LIKE a pattern), tinting the rows each one lets through;
	finally only the row that passes all three stays lit.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const PASS = [
		[1, 0, 1, 1, 0],
		[0, 1, 1, 1, 0],
		[1, 1, 1, 0, 0]
	];
	const STRIP = [178, 196, 214];
	const all = (r: number) => PASS.every((s) => s[r]);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="20" y="12" width="145" height="14" rx="3" />
	{#each range(5) as r (r)}
		<g class="t" style:opacity={p >= 4 && !all(r) ? 0.3 : 1}>
			{#each range(4) as c (c)}
				<rect
					class="t cell"
					class:hot={p >= 1 && p < 4 && PASS[p - 1][r] === 1}
					class:ok={p >= 4 && all(r)}
					x={cx(20, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
	{#each STRIP as x, k (k)}
		<g class="c{k + 2}">
			<rect
				class="t fill"
				{x}
				y="12"
				width="14"
				height="14"
				rx="3"
				style:opacity={p > k ? 1 : 0.25}
			/>
			{#each range(5) as r (r)}
				<rect
					class="t oc"
					class:soft={!PASS[k][r]}
					class:fill={PASS[k][r] === 1}
					{x}
					y={ry(12, r)}
					width="14"
					height="14"
					rx="3"
					style:opacity={p > k ? 1 : 0}
					style:transform={p > k ? 'none' : 'scale(0.3)'}
					style:transition-delay="{r * 60}ms"
				/>
			{/each}
		</g>
	{/each}
</svg>
