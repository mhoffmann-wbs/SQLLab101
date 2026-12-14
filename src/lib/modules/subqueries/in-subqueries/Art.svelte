<!-- Tile illustration: a short list produced by a subquery feeds a filter on the rows (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import TableArt from '#lib/ui/TableArt.svelte';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<TableArt x={14} cols={1} rows={3} cellW={30} tone="c2" pickRows={[0, 1, 2]} />
	<path class="line draw" style="--d: 0.1s" d="M47,52L100,52" pathLength="1" />
	<g class="c2">
		<rect class="soft" x="100" y="38" width="28" height="28" rx="4" />
		<path class="line" d="M106,48H122M106,52H122M106,56H116" />
	</g>
	<path class="guide fade" style="--d: 0.5s" d="M132,52L160,52" />
	<TableArt x={160} cols={2} rows={5} cellW={26} pickRows={[0, 2, 3]} dropRows={[1, 4]} />
</svg>
