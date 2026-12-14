<!-- Dev-only: the schema diagram (404 in production builds). -->
<script lang="ts">
	import SchemaDiagram from '#lib/viz/SchemaDiagram.svelte';
	let selected = $state<string | null>('books');
</script>

<main style="max-width: 900px; margin: 2rem auto; padding: 0 1rem">
	<h1>Schema diagram</h1>
	<p>Selected: {selected}</p>
	<SchemaDiagram label="The bookshop database" bind:selected />
</main>
