<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): rows belong to two partitions (two
	colours). A window frame wraps the first partition, its total is written next to every one of its rows,
	then the frame moves to the second partition. No row disappears; the new column is the window value.
-->
<script lang="ts">
	import { ART_H, ART_W, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	// partition of each row, and the width of its window value
	const PART = [0, 0, 0, 1, 1];
	const TOTAL = [72, 40];
	const filled = (r: number) => (PART[r] === 0 ? p >= 2 : p >= 4);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="24" y="12" width="75" height="14" rx="3" />
	<rect
		class="t fill c3"
		x="142"
		y="12"
		width="72"
		height="14"
		rx="3"
		style:opacity={p >= 2 ? 1 : 0}
	/>
	<rect
		class="t soft c2"
		x="18"
		y={ry(12, 0) - 3}
		width="202"
		height="54"
		rx="5"
		style:opacity={p >= 1 && p <= 2 ? 1 : 0}
	/>
	<rect
		class="t soft c2"
		x="18"
		y={ry(12, 3) - 3}
		width="202"
		height="37"
		rx="5"
		style:opacity={p === 3 || p === 4 ? 1 : 0}
	/>
	<path class="axis" d="M104,60H138" />
	{#each range(5) as r (r)}
		<rect class={PART[r] ? 'gb' : 'ga'} x="24" y={ry(12, r)} width="30" height="14" rx="2" />
		<rect class="cell" x="57" y={ry(12, r)} width="42" height="14" rx="2" />
		<rect class="null" x="142" y={ry(12, r)} width="72" height="14" rx="2" />
		<rect
			class="t fill c3 ox"
			x="142"
			y={ry(12, r)}
			width={TOTAL[PART[r]]}
			height="14"
			rx="2"
			style:opacity={filled(r) ? 0.8 : 0}
			style:transform={filled(r) ? 'none' : 'scaleX(0.1)'}
			style:transition-delay="{(r % 3) * 80}ms"
		/>
	{/each}
</svg>

<style>
	.ga {
		fill: color-mix(in srgb, var(--series-1) 65%, transparent);
	}
	.gb {
		fill: color-mix(in srgb, var(--series-4) 65%, transparent);
	}
</style>
