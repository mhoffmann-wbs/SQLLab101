<!-- Tile illustration: a calendar grid where a day is picked and, on hover, a day seven days later lights up (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';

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
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<rect class="fill" x={x0} y="6" width={cols * (cell + gap) - gap} height="14" rx="3" />
	{#each Array.from({ length: cols * rows }, (_, n) => n) as n (n)}
		{@const p = pos(n)}
		{#if n === start}
			<rect class="fill c2" x={p.x} y={p.y} width={cell} height={cell} rx="3" />
		{:else if n === end}
			<rect class="soft c2" x={p.x} y={p.y} width={cell} height={cell} rx="3" />
			<rect class="fill c2 reveal" x={p.x} y={p.y} width={cell} height={cell} rx="3" />
		{:else}
			<rect class="soft" x={p.x} y={p.y} width={cell} height={cell} rx="3" />
		{/if}
	{/each}
</svg>
