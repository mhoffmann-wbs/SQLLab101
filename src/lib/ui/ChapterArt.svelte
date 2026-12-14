<!--
	Decorative illustration for a chapter tile on the start page (vocabulary in art.css). The resting
	state is the finished picture; hovering or focusing the surrounding `.tile` plays the animation.
-->
<script lang="ts">
	import { ART_H, ART_W } from './art.ts';
	import TableArt from './TableArt.svelte';

	let { chapter }: { chapter: string } = $props();
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	{#if chapter === 'select'}
		<TableArt pickCols={[0, 2]} />
	{:else if chapter === 'filtering'}
		<TableArt pickRows={[1, 3]} dropRows={[0, 2, 4]} />
	{:else if chapter === 'null'}
		<TableArt
			nulls={[
				[0, 2],
				[2, 1],
				[3, 3]
			]}
		/>
	{:else if chapter === 'aggregation'}
		<TableArt x={20} cols={2} rows={5} cellW={36} pickRows={[0, 1]} />
		<path class="line draw" d="M110,60H140" pathLength="1" />
		<TableArt x={156} cols={2} rows={2} cellW={28} tone="c2" />
	{:else if chapter === 'joins'}
		<TableArt x={20} cols={2} rows={5} cellW={34} />
		<TableArt x={150} cols={2} rows={4} cellW={34} tone="c2" />
		{#each [[0, 1], [1, 0], [3, 2]] as [a, b], i (i)}
			<path
				class="line draw"
				style="--d: {0.1 + i * 0.15}s"
				d="M93,{36 + a * 17}L150,{36 + b * 17}"
				pathLength="1"
			/>
		{/each}
	{:else}
		<TableArt />
	{/if}
</svg>
