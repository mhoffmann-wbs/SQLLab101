<!--
	Tile illustration, 5 phases: a table with one NULL (dashed) cell; each row gets a verdict, green
	(true) or red (false); the NULL row gets only a dashed "?", neither true nor false; false rows fade;
	the NULL row fades too, so only the clear true rows are kept.
-->
<script lang="ts">
	import { ART_H, ART_W, colX as cx, range, rowY as ry } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	// verdict per row: 1 true, 0 false, -1 unknown (the NULL row)
	const V = [1, 0, -1, 1, 0];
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
			style:opacity={V[r] === 1 ? 1 : V[r] === 0 ? (p >= 3 ? 0.2 : 1) : p >= 4 ? 0.2 : 1}
		>
			{#each range(4) as c (c)}
				{#if r === 2 && c === 1}
					<rect class="null" x={cx(24, c, 34)} y={ry(12, r)} width="34" height="14" rx="2" />
					<rect
						class="t hot"
						x={cx(24, c, 34)}
						y={ry(12, r)}
						width="34"
						height="14"
						rx="2"
						style:opacity={p === 2 || p === 3 ? 1 : 0}
					/>
				{:else}
					<rect
						class="t cell"
						class:ok={V[r] === 1 && p >= 3}
						x={cx(24, c, 34)}
						y={ry(12, r)}
						width="34"
						height="14"
						rx="2"
					/>
				{/if}
			{/each}
			{#if V[r] === -1}
				<rect
					class="t guide"
					x="184"
					y={ry(12, r)}
					width="26"
					height="14"
					rx="3"
					style:opacity={p >= 2 ? 1 : 0}
				/>
				<text
					class="t label"
					x="197"
					y={ry(12, r) + 11}
					text-anchor="middle"
					style:opacity={p >= 2 ? 1 : 0}
				>
					?
				</text>
			{:else}
				<rect
					class="t oc"
					class:ok={V[r] === 1}
					class:no={V[r] === 0}
					x="184"
					y={ry(12, r)}
					width="26"
					height="14"
					rx="3"
					style:opacity={p >= 1 ? 1 : 0}
					style:transform={p >= 1 ? 'none' : 'scale(0.3)'}
					style:transition-delay="{p === 1 ? r * 90 : 0}ms"
				/>
			{/if}
		</g>
	{/each}
</svg>
