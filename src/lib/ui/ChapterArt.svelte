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
	{:else if chapter === 'subqueries'}
		<!-- an inner query hands one value to the outer table -->
		<TableArt x={20} cols={3} rows={5} cellW={30} pickRows={[1, 3]} dropRows={[0, 2, 4]} />
		<rect class="guide" x="138" y="22" width="84" height="64" rx="6" />
		<TableArt x={150} y={30} cols={2} rows={2} cellW={26} tone="c2" />
		<path class="line draw" d="M136,54H120" pathLength="1" />
	{:else if chapter === 'set-operations'}
		<!-- two results stacked into one -->
		<TableArt x={20} y={12} cols={2} rows={2} cellW={34} />
		<TableArt x={20} y={66} cols={2} rows={2} cellW={34} tone="c2" />
		<path class="line draw" d="M96,38L140,60M96,92L140,60" pathLength="1" />
		<TableArt x={146} y={18} cols={2} rows={4} cellW={34} tone="c3" />
	{:else if chapter === 'window-functions'}
		<!-- a frame slides over the rows; every row stays -->
		<TableArt x={40} cols={4} rows={5} cellW={36} pickCols={[3]} />
		<rect class="guide move" style="--y1: 34px" x="34" y="26" width="168" height="37" rx="4" />
	{:else if chapter === 'changing-data'}
		<!-- one row changes, one is deleted, a new one arrives at the bottom -->
		<TableArt x={40} cols={4} rows={4} cellW={40} pickRows={[1]} dropRows={[3]} />
		<rect class="guide" x="36" y="94" width="174" height="20" rx="4" />
		{#each [0, 1, 2, 3] as c (c)}
			<rect
				class="soft cell turn"
				style="--to: var(--series-3); --i: {c + 4}"
				x={40 + c * 43}
				y="97"
				width="40"
				height="14"
				rx="2"
			/>
		{/each}
	{:else if chapter === 'creating-tables'}
		<!-- a new, empty table: its header is defined, its rows are still blank; a column is added -->
		<TableArt
			x={36}
			cols={3}
			rows={4}
			cellW={40}
			nulls={[0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c): [number, number] => [r, c]))}
		/>
		<rect class="guide" x="164" y="8" width="48" height="90" rx="4" />
		<TableArt
			x={168}
			cols={1}
			rows={4}
			cellW={40}
			tone="c3"
			nulls={[0, 1, 2, 3].map((r): [number, number] => [r, 0])}
		/>
	{:else if chapter === 'modelling'}
		<!-- two tables and the small link table between them -->
		<TableArt x={14} cols={2} rows={4} cellW={30} />
		<TableArt x={104} y={30} cols={2} rows={3} cellW={14} tone="c3" />
		<TableArt x={166} cols={2} rows={4} cellW={30} tone="c2" />
		{#each [[0, 0], [1, 2], [3, 1]] as [a, b], i (i)}
			<path
				class="line draw"
				style="--d: {0.1 + i * 0.15}s"
				d="M77,{36 + a * 17}L104,{54 + i * 17}M135,{54 + i * 17}L166,{36 + b * 17}"
				pathLength="1"
			/>
		{/each}
	{:else if chapter === 'indexes'}
		<!-- a small tree beside the table: the path from its root down a leaf points at one row -->
		<rect class="ink" x="34" y="14" width="40" height="16" rx="4" />
		{#each [0, 1, 2] as i (i)}
			<path class="axis" d="M{44 + i * 10},30L{22 + i * 34},62" />
			<rect class="ink" x={8 + i * 34} y="62" width="28" height="14" rx="3" />
		{/each}
		<path class="line c2 draw" d="M64,30L90,62" pathLength="1" />
		<path class="line c2 draw" style="--d: 0.5s" d="M100,69L126,87" pathLength="1" />
		<TableArt x={126} cols={3} rows={5} cellW={30} pickRows={[3]} />
	{:else if chapter === 'transactions'}
		<!-- three changes in one bracket: on hover they apply together -->
		<rect class="guide" x="16" y="22" width="76" height="76" rx="6" />
		{#each [0, 1, 2] as i (i)}
			<rect class="soft c3" x="26" y={34 + i * 20} width={56 - i * 10} height="12" rx="3" />
		{/each}
		<path class="line draw" d="M94,60H118" pathLength="1" />
		<TableArt x={124} cols={3} rows={5} cellW={30} pickRows={[1, 2, 4]} />
	{:else}
		<TableArt />
	{/if}
</svg>
