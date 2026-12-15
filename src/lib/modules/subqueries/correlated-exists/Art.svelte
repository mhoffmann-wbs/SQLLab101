<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): every row of the left table in turn
	sends a probe into the right table. A probe that finds a partner (EXISTS) turns its row green, one that
	finds nothing stops short and turns red; at the end the rows without a partner fade out.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	// partner row on the right for each left row (-1: none)
	const PARTNER = [1, -1, 3, -1];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="20" y="12" width="71" height="14" rx="3" />
	<rect class="fill c2" x="150" y="12" width="71" height="14" rx="3" />
	{#each range(4) as r (r)}
		{@const done = p >= r + 1}
		{@const probing = p === r + 1}
		<g class="t" style:opacity={p >= 5 && PARTNER[r] < 0 ? 0.18 : 1}>
			{#each range(2) as c (c)}
				<rect
					class="t cell"
					class:hot={probing}
					class:ok={done && !probing && PARTNER[r] >= 0}
					class:no={done && !probing && PARTNER[r] < 0}
					x={cx(20, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
		<g class="c2">
			{#each range(2) as c (c)}
				<rect
					class="t cell"
					class:ok={PARTNER.indexOf(r) >= 0 && p > PARTNER.indexOf(r)}
					x={cx(150, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
				/>
			{/each}
		</g>
		{#if PARTNER[r] >= 0}
			<path
				class="t line c2 wire"
				d="M93,{ry(12, r) + 7}C120,{ry(12, r) + 7} 125,{ry(12, PARTNER[r]) + 7} 148,{ry(
					12,
					PARTNER[r]
				) + 7}"
				pathLength="1"
				style:stroke-dashoffset={p > r ? 0 : 1}
			/>
		{:else}
			<path
				class="t line bad wire"
				d="M93,{ry(12, r) + 7}H118"
				pathLength="1"
				style:stroke-dashoffset={p > r ? 0 : 1}
			/>
			<circle
				class="t dot bad oc"
				cx="122"
				cy={ry(12, r) + 7}
				r="3.5"
				style:opacity={p > r ? 1 : 0}
				style:transform={p > r ? 'none' : 'scale(0)'}
				style:transition-delay="{p > r ? 450 : 0}ms"
			/>
		{/if}
	{/each}
</svg>
