<!-- Tile illustration: rows sorted into coloured groups, one result row per group (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<g class="c1">
		<rect class="fill" x="20" y="12" width="40" height="14" rx="3" />
		<rect class="soft" x="20" y="29" width="40" height="14" rx="2" />
		<rect class="soft" x="20" y="46" width="40" height="14" rx="2" />
	</g>
	<g class="c2">
		<rect class="fill" x="20" y="66" width="40" height="14" rx="2" />
		<rect class="soft" x="20" y="83" width="40" height="14" rx="2" />
	</g>
	<g class="c3">
		<rect class="fill" x="20" y="100" width="40" height="14" rx="2" />
	</g>
	<path class="line draw" d="M72,62H110" pathLength="1" />
	<g class="c1">
		<rect class="soft" x="122" y="29" width="46" height="14" rx="2" />
		<rect class="fill" x="172" y="29" width="30" height="14" rx="2" />
	</g>
	<g class="c2">
		<rect class="soft" x="122" y="66" width="46" height="14" rx="2" />
		<rect class="fill" x="172" y="66" width="22" height="14" rx="2" />
	</g>
	<g class="c3">
		<rect class="soft" x="122" y="100" width="46" height="14" rx="2" />
		<rect class="fill" x="172" y="100" width="12" height="14" rx="2" />
	</g>
</svg>
