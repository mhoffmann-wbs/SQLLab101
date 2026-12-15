<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): a subquery produces a short list,
	the list is packed into IN (...), and each row of the outer table is checked against it: matches turn
	green, the others red and fade.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const IN = [true, false, true, true, false];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="c2">
		<rect class="fill" x="14" y="12" width="30" height="14" rx="3" />
		{#each range(3) as r (r)}
			<rect
				class="t cell"
				class:hot={p >= 1 && p < 3}
				style:transition-delay="{r * 80}ms"
				x="14"
				y={ry(12, r)}
				width="30"
				height="14"
				rx="2"
			/>
		{/each}
	</g>
	<path
		class="t line c2 wire"
		d="M48,46H98"
		pathLength="1"
		style:stroke-dashoffset={p >= 2 ? 0 : 1}
	/>
	<g class="t c2 oc" style:opacity={p >= 2 ? 1 : 0} style:transform="scale({p >= 2 ? 1 : 0.4})">
		<rect class="soft" x="100" y="32" width="28" height="28" rx="4" />
		<path class="line" d="M106,42H122M106,46H122M106,50H116" />
	</g>
	<path
		class="t guide wire"
		d="M132,46H158"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 ? 0 : 1}
	/>
	<rect class="fill" x="160" y="12" width="54" height="14" rx="3" />
	{#each range(5) as r (r)}
		<g class="t" style:opacity={p >= 5 && !IN[r] ? 0.18 : 1} style:transition-delay="{r * 40}ms">
			{#each range(2) as c (c)}
				<rect
					class="t cell"
					class:ok={p >= 4 && IN[r]}
					class:no={p >= 4 && !IN[r]}
					style:transition-delay="{r * 90}ms"
					x={cx(160, c, 26)}
					y={ry(12, r)}
					width="26"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
	{/each}
</svg>
