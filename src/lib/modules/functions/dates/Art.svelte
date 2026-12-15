<!--
	Tile illustration, a story in 5 phases (ArtPhases): in a calendar one day is picked, the seven days
	after it light up one after the other (adding days), the day it lands on turns green with "+7", and
	the stretch in between fades back. At rest: the finished picture.
-->
<script lang="ts">
	import { ART_H, ART_W, range } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);

	const cols = 7;
	const rows = 4;
	const cell = 22;
	const gap = 4;
	const x0 = 29;
	const y0 = 24;
	const pos = (n: number) => ({
		x: x0 + (n % cols) * (cell + gap),
		y: y0 + Math.floor(n / cols) * (cell + gap)
	});
	const start = 9;
	const end = start + 7;
	const e = pos(end);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x={x0} y="6" width={cols * (cell + gap) - gap} height="14" rx="3" />
	{#each range(cols * rows) as n (n)}
		{@const q = pos(n)}
		{@const between = n > start && n < end}
		<rect class="cell" x={q.x} y={q.y} width={cell} height={cell} rx="3" />
		{#if between}
			<rect
				class="t hot"
				x={q.x}
				y={q.y}
				width={cell}
				height={cell}
				rx="3"
				style:opacity={p >= 2 && p < 4 ? 1 : 0}
				style:transition-delay="{p === 2 ? (n - start - 1) * 90 : 0}ms"
			/>
		{/if}
		{#if n === start}
			<rect
				class="t hot"
				x={q.x}
				y={q.y}
				width={cell}
				height={cell}
				rx="3"
				style:opacity={p >= 1 ? 1 : 0}
			/>
		{/if}
	{/each}
	<rect
		class="t ok oc"
		x={e.x}
		y={e.y}
		width={cell}
		height={cell}
		rx="3"
		style:opacity={p >= 3 ? 1 : 0}
		style:transform={p >= 3 ? 'none' : 'scale(0.4)'}
	/>
	<text
		class="t label"
		x={e.x + cell / 2}
		y={e.y + 15}
		text-anchor="middle"
		style:opacity={p >= 4 ? 1 : 0}
	>
		+7
	</text>
</svg>
