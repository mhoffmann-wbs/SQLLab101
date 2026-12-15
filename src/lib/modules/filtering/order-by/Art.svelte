<!--
	Tile illustration, 6 phases: five bars in no particular order; then the shortest bar steps into the
	first slot, the next shortest into the second and so on (each turns green once placed) until the
	bars climb from short to tall.
-->
<script lang="ts">
	import { ART_H, ART_W, range, tr } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
	const H = [52, 24, 70, 38, 60];
	const STEP = 34;
	const RANK = H.map((h) => H.filter((o) => o < h).length);
	/** Slot of bar i after k bars have been placed: the placed ones in order, the rest keep their order. */
	const slot = (i: number, k: number) =>
		RANK[i] < k ? RANK[i] : k + range(i).filter((j) => RANK[j] >= k).length;
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<line class="axis" x1="30" y1="100" x2="210" y2="100" />
	{#each H as h, i (i)}
		<rect
			class="t fill"
			class:c1={RANK[i] >= p}
			class:c2={RANK[i] === p - 1 && p < 5}
			class:c3={RANK[i] < p - 1 || p === 5}
			x="36"
			y={100 - h}
			width="24"
			height={h}
			rx="3"
			style:transform={tr(slot(i, p) * STEP)}
		/>
	{/each}
</svg>
