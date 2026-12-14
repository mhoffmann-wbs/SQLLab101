<!-- Tile illustration: groups pass a threshold line, the small group fades out (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<path class="axis" d="M30,100H210" />
	<g class="c1">
		<rect class="fill grow" style="--i: 0" x="44" y="40" width="28" height="60" rx="3" />
		<rect class="fill grow" style="--i: 1" x="88" y="70" width="28" height="30" rx="3" />
		<rect class="fill grow" style="--i: 2" x="132" y="28" width="28" height="72" rx="3" />
		<rect class="fill grow" style="--i: 3" x="176" y="82" width="28" height="18" rx="3" />
	</g>
	<path class="guide" d="M30,56H210" />
	<g class="c2">
		<rect class="soft" x="88" y="70" width="28" height="30" rx="3" />
		<rect class="soft" x="176" y="82" width="28" height="18" rx="3" />
	</g>
</svg>
