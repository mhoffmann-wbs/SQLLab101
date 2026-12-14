<!-- Tile illustration: two overlapping groups of rows with the overlap highlighted (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<g class="c1">
		<circle class="soft" cx="92" cy="58" r="40" />
		<circle class="line" cx="92" cy="58" r="40" />
	</g>
	<g class="c2">
		<circle class="soft" cx="148" cy="58" r="40" />
		<circle class="line" cx="148" cy="58" r="40" />
	</g>
	<g class="c1">
		<rect class="fill" x="70" y="40" width="20" height="6" rx="2" />
		<rect class="fill" x="70" y="56" width="20" height="6" rx="2" />
		<rect class="fill" x="70" y="72" width="20" height="6" rx="2" />
	</g>
	<g class="c2">
		<rect class="fill" x="150" y="40" width="20" height="6" rx="2" />
		<rect class="fill" x="150" y="56" width="20" height="6" rx="2" />
		<rect class="fill" x="150" y="72" width="20" height="6" rx="2" />
	</g>
	<g class="c3">
		<rect class="fill pop" style="--i: 1" x="110" y="48" width="20" height="6" rx="2" />
		<rect class="fill pop" style="--i: 2" x="110" y="64" width="20" height="6" rx="2" />
	</g>
</svg>
