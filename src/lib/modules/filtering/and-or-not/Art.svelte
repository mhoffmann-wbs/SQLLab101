<!-- Tile illustration: two overlapping circles (A and B); the overlap is the AND result (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<g class="c1">
		<circle class="soft" cx="98" cy="58" r="36" />
		<circle class="line" cx="98" cy="58" r="36" />
	</g>
	<g class="c2">
		<circle class="soft" cx="142" cy="58" r="36" />
		<circle class="line" cx="142" cy="58" r="36" />
	</g>
	<g class="c3 fade">
		<rect class="fill" x="112" y="50" width="16" height="16" rx="4" />
	</g>
</svg>
