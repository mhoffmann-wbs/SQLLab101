<!-- Tile illustration (phases): two sessions (blue and orange) reach for the same table row. The first one gets
	there and locks the row; the second one's line stops at a lock and waits (dashed); the first commits, the lock
	opens and the second one goes through. -->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const TX = 124;
	const ROW = 2;
	const rowMid = ry(12, ROW) + 7;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<circle class="dot c1" cx="26" cy="34" r="9" />
	<circle class="dot c2" cx="26" cy="90" r="9" />
	<rect class="fill" x={TX} y="12" width="102" height="14" rx="3" />
	{#each range(5) as r (r)}
		{#each range(3) as c (c)}
			<rect
				class="t cell"
				class:hot={r === ROW && p >= 1 && p < 5}
				class:ok={r === ROW && p >= 5}
				x={cx(TX, c, 32)}
				y={ry(12, r)}
				width="32"
				height="14"
				rx="2"
			/>
		{/each}
	{/each}
	<!-- session 1 reaches the row -->
	<path
		class="t line c1 wire"
		d="M38,34C70,34 80,{rowMid} 108,{rowMid}"
		pathLength="1"
		style:stroke-dashoffset={p >= 1 ? 0 : 1}
		style:opacity={p >= 5 ? 0.35 : 1}
	/>
	<!-- the lock -->
	<g
		class="t oc"
		style:opacity={p >= 2 && p < 5 ? 1 : 0}
		style:transform={p >= 2 ? 'none' : 'scale(0.3)'}
	>
		<rect class="ink lit" x="104" y={rowMid - 8} width="14" height="16" rx="3" />
	</g>
	<!-- session 2 waits at the lock, then goes through -->
	<path
		class="t line c2 wire dashed"
		d="M38,90C60,90 70,{rowMid + 14} 90,{rowMid + 14}"
		pathLength="1"
		style:stroke-dashoffset={p >= 3 ? 0 : 1}
		style:opacity={p >= 5 ? 0 : 1}
	/>
	<path
		class="t line c2 wire"
		d="M38,90C70,90 80,{rowMid} 108,{rowMid}"
		pathLength="1"
		style:stroke-dashoffset={p >= 5 ? 0 : 1}
	/>
	<path
		class="t line c3 wire"
		d="M104,{rowMid + 20}l5,5l9,-10"
		pathLength="1"
		style:stroke-dashoffset={p === 4 ? 0 : 1}
	/>
</svg>
