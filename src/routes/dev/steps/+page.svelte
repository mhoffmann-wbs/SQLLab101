<!-- Dev-only test bench for the step player (404 in production builds). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import StepPlayer from '#lib/viz/StepPlayer.svelte';
	import DialectSwitch from '#lib/ui/DialectSwitch.svelte';
	import { dialect } from '#lib/sql/dialect.svelte.ts';

	onMount(() => dialect.load());
</script>

<main style="max-width: 900px; margin: 2rem auto; padding: 0 1rem">
	<h1>Step player</h1>
	<DialectSwitch label="SQL dialect" />
	<h2>WHERE with NULL</h2>
	<StepPlayer sql="SELECT title, price FROM books WHERE price < 15" start="where" />
	<h2>Everything</h2>
	<StepPlayer
		sql="SELECT DISTINCT author_id FROM books WHERE stock > 0 ORDER BY author_id DESC LIMIT 4"
	/>
	<h2>Sort key not selected, NULL order</h2>
	<StepPlayer sql="SELECT title FROM books ORDER BY price DESC, id" start="orderBy" />
	<h2>Unsupported</h2>
	<StepPlayer sql="SELECT COUNT(*) FROM books" />
</main>
