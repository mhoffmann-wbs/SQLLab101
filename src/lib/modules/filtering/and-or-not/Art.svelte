<!--
	Tile illustration, 5 phases: circle A appears (the rows that meet condition A); circle B appears;
	OR keeps everything in either circle; AND keeps only the overlap; "A AND NOT B" keeps A without the
	overlap, and B is struck out (see art.css).
-->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 5);
	const p = $derived(art.phase);
	// A and B circles overlap in this lens; the crescent is A without B
	const LENS = 'M120,29.5A36,36 0 0 1 120,86.5A36,36 0 0 1 120,29.5Z';
	const CRESCENT = 'M120,29.5A36,36 0 1 0 120,86.5A36,36 0 0 1 120,29.5Z';
	const WORD = ['', '', 'OR', 'AND', 'AND NOT'];
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<g class="c1">
		<circle class="soft" cx="98" cy="58" r="36" />
		<circle class="line" cx="98" cy="58" r="36" />
	</g>
	<g
		class="c2 t oc"
		style:opacity={p >= 1 ? 1 : 0}
		style:transform={p >= 1 ? 'none' : 'scale(0.3)'}
	>
		<circle class="soft" cx="142" cy="58" r="36" />
		<circle class="line" cx="142" cy="58" r="36" />
	</g>
	<circle class="t hot" cx="98" cy="58" r="36" style:opacity={p === 2 ? 1 : 0} />
	<circle class="t hot" cx="142" cy="58" r="36" style:opacity={p === 2 ? 1 : 0} />
	<circle class="t no" cx="142" cy="58" r="36" style:opacity={p >= 4 ? 1 : 0} />
	<path class="t ok" d={LENS} style:opacity={p === 3 ? 1 : 0} />
	<path class="t ok" d={CRESCENT} style:opacity={p >= 4 ? 1 : 0} />
	<text class="label" x="120" y="112" text-anchor="middle">{WORD[p]}</text>
</svg>
