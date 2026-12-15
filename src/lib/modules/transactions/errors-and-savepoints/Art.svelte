<!-- Tile illustration (phases): inside a transaction a statement succeeds and a SAVEPOINT marker is set; the next
	statement fails (red); the work after the marker is rolled back (the failed bar and a second one vanish); a new
	statement runs from the marker and succeeds, and everything before the marker is kept; an outline marks the undone work. -->
<script lang="ts">
	import { ART_H, ART_W } from '#lib/ui/art.ts';
	import { ArtPhases } from '#lib/ui/artPhases.svelte.ts';

	const art = new ArtPhases(() => 6);
	const p = $derived(art.phase);
</script>

<svg
	class="art"
	viewBox="0 0 {ART_W} {ART_H}"
	aria-hidden="true"
	focusable="false"
	{@attach art.attach}
>
	<rect class="guide" x="40" y="8" width="160" height="104" rx="6" />
	<!-- 1: ok before the savepoint -->
	<rect
		class="t ok ox"
		x="54"
		y="18"
		width="96"
		height="12"
		rx="3"
		style:opacity={p >= 1 ? 1 : 0}
		style:transform={p >= 1 ? 'none' : 'scaleX(0.1)'}
	/>
	<path class="axis" d="M50,40H190" />
	<g
		class="t c2 oc"
		style:opacity={p >= 2 ? 1 : 0}
		style:transform={p >= 2 ? 'none' : 'scale(0.2)'}
	>
		<circle class="dot" cx="50" cy="40" r="5" />
	</g>
	<!-- 2: fails -->
	<rect
		class="t soft ox"
		class:no={p >= 4}
		class:hot={p === 3}
		x="54"
		y="50"
		width="120"
		height="12"
		rx="3"
		style:opacity={p >= 3 && p < 5 ? 1 : 0}
		style:transform={p >= 3 ? 'none' : 'scaleX(0.1)'}
	/>
	<!-- 3: stays pending until the rollback, then is gone -->
	<rect
		class="t soft ox"
		class:no={p >= 4}
		x="54"
		y="72"
		width="80"
		height="12"
		rx="3"
		style:opacity={p >= 3 && p < 5 ? 1 : 0}
		style:transform={p >= 3 ? 'none' : 'scaleX(0.1)'}
		style:transition-delay="{p === 3 ? 150 : 0}ms"
	/>
	<!-- what the rollback undid stays as an outline -->
	<rect
		class="t ghost bad"
		x="54"
		y="72"
		width="80"
		height="12"
		rx="3"
		style:opacity={p >= 5 ? 1 : 0}
	/>
	<!-- rollback arrow back to the marker -->
	<path
		class="t line c2 wire"
		d="M184,56C206,56 206,40 192,40M196,35L190,40L196,45"
		pathLength="1"
		style:stroke-dashoffset={p >= 4 && p < 6 ? 0 : 1}
		style:opacity={p === 4 ? 1 : 0}
	/>
	<!-- 4: a new attempt from the marker works -->
	<rect
		class="t ok ox"
		x="54"
		y="50"
		width="100"
		height="12"
		rx="3"
		style:opacity={p >= 5 ? 1 : 0}
		style:transform={p >= 5 ? 'none' : 'scaleX(0.1)'}
	/>
</svg>
