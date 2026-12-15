<!--
	Tile illustration, told in phases (see art.css, artPhases.svelte.ts): WHERE picks two rows (orange), the old
	value in the last column of each shrinks away, a new value pops in (green), and the pick is released.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	const PICK = [false, true, false, true, false];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="fill" x="30" y="12" width="147" height="14" rx="3" />
	{#each range(5) as r (r)}
		<g class="t" style:opacity={p >= 1 && p < 3 && !PICK[r] ? 0.5 : 1}>
			{#each range(4) as c (c)}
				{@const swap = PICK[r] && c === 3}
				<rect
					class="t cell oc"
					class:hot={PICK[r] && p >= 1 && p < 3}
					x={cx(30, c, 34)}
					y={ry(12, r)}
					width="34"
					height="14"
					rx="2"
					style:opacity={swap && p >= 2 ? 0 : 1}
					style:transform="scale({swap && p >= 2 ? 0.3 : 1})"
				/>
				{#if swap}
					<rect
						class="t ok oc"
						x={cx(30, c, 34)}
						y={ry(12, r)}
						width="34"
						height="14"
						rx="2"
						style:opacity={p >= 3 ? 1 : 0}
						style:transform="scale({p >= 3 ? 1 : 0.2})"
						style:transition-delay="{r * 40}ms"
					/>
				{/if}
			{/each}
		</g>
	{/each}
</svg>
