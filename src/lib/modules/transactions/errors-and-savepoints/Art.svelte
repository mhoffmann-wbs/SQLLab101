<!-- Tile illustration: a transaction's statements, one fails; hovering rolls back to the savepoint marker (see art.css). -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
</script>

<svg class="art" viewBox="0 0 {ART_W} {ART_H}" aria-hidden="true" focusable="false">
	<rect class="guide" x="40" y="12" width="160" height="96" rx="6" />
	<rect class="soft c3" x="54" y="24" width="96" height="12" rx="3" />
	<path class="axis" d="M50,46H190" />
	<circle class="dot c2" cx="50" cy="46" r="4" />
	<rect class="soft bad reveal" style="--d: 0s" x="54" y="56" width="120" height="12" rx="3" />
	<rect class="soft c3" x="54" y="80" width="80" height="12" rx="3" />
	<path class="line c2 draw" style="--d: 0.3s" d="M180,62C200,62 200,46 186,46" pathLength="1" />
</svg>
