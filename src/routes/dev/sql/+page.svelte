<!-- Dev-only test bench for the SQL panel and dialect handling (404 in production builds). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import SqlPanel from '#lib/editor/SqlPanel.svelte';
	import DialectSwitch from '#lib/ui/DialectSwitch.svelte';
	import { dialect } from '#lib/sql/dialect.svelte.ts';

	onMount(() => dialect.load());

	const txError =
		'BEGIN;\nUPDATE books SET stock = 99 WHERE id = 7;\nINSERT INTO books SELECT * FROM books WHERE id = 7;\nSELECT stock FROM books WHERE id = 7;\nCOMMIT;\nSELECT stock FROM books WHERE id = 7;';
	const txOpen = 'BEGIN;\nUPDATE books SET stock = 99 WHERE id = 7;';
	const multi =
		'UPDATE books SET stock = stock + 1 WHERE stock = 0;\nSELECT title, stock FROM books WHERE stock < 3;';
</script>

<main style="max-width: 900px; margin: 2rem auto; padding: 0 1rem">
	<h1>SQL panel</h1>
	<DialectSwitch label="SQL dialect" />

	<h2>Same in every dialect</h2>
	<SqlPanel snippet="SELECT * FROM books ORDER BY price DESC;" />

	<h2>Differs: string concatenation</h2>
	<SqlPanel
		snippet={{
			sql: "SELECT name || ' (' || country || ')' AS label FROM authors;",
			mysql: "SELECT CONCAT(name, ' (', country, ')') AS label FROM authors;",
			features: ['concat']
		}}
	/>

	<h2>Differs: year of a date</h2>
	<SqlPanel
		snippet={{
			sql: 'SELECT id, EXTRACT(YEAR FROM ordered_on) AS year FROM orders;',
			sqlite: "SELECT id, CAST(strftime('%Y', ordered_on) AS INTEGER) AS year FROM orders;",
			mysql: 'SELECT id, YEAR(ordered_on) AS year FROM orders;',
			features: ['extractYear']
		}}
	/>

	<h2>Several statements, DML and an error</h2>
	<SqlPanel snippet={multi} />
	<SqlPanel snippet="SELECT nope FROM books;" />

	<h2>Transactions: an error inside one (continueOnError, fresh), an open one</h2>
	<SqlPanel fresh continueOnError snippet={txError} />
	<SqlPanel snippet={txOpen} />
</main>
