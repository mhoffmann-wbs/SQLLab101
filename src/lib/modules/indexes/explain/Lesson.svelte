<!--
	A real query plan, taken apart: click a part of the plan to read what it means. Shows SQLite's plan
	in SQLite mode and PostgreSQL's otherwise (MySQL's EXPLAIN is a table; the text says so). The plans
	come from plans.ts, which indexes.test.ts checks against the engines.
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { dialectNames } from '#lib/sql/types.ts';
	import { explanations, joinQuery, plans, type PartKey } from './plans.ts';

	const text = {
		en: {
			query: 'The query',
			plan: (e: string) => `The plan in ${e}: select a part`,
			mysql:
				'MySQL prints its plan as a table, one row per table. Here is PostgreSQL’s plan for the same query.'
		},
		de: {
			query: 'Die Abfrage',
			plan: (e: string) => `Der Plan in ${e}: Wähle einen Teil`,
			mysql:
				'MySQL gibt seinen Plan als Tabelle aus, eine Zeile pro Tabelle. Hier ist der Plan von PostgreSQL für dieselbe Abfrage.'
		}
	};
	const lang = $derived(currentLang());
	const s = $derived(text[lang]);

	const which = $derived(dialect.current === 'sqlite' ? 'sqlite' : 'postgres');
	const lines = $derived(plans[which]);
	let chosen = $state<PartKey | null>(null);
	const selected = $derived<PartKey>(
		chosen && lines.some((l) => l.some((seg) => typeof seg !== 'string' && seg[1] === chosen))
			? chosen
			: which === 'sqlite'
				? 'search'
				: 'nested'
	);
	const planId = $props.id();
</script>

<div class="panel lesson">
	<p class="label">{s.query}</p>
	<pre class="query">{joinQuery}</pre>
	{#if dialect.current === 'mysql'}<p class="note">{s.mysql}</p>{/if}

	<p class="label" id={planId}>{s.plan(dialectNames[which])}</p>
	<div class="plan" role="group" aria-labelledby={planId}>
		{#each lines as line, i (i)}
			<div class="line">
				{#each line as seg, j (j)}
					<!-- No whitespace inside the buttons: it would show in the plan. -->
					<!-- prettier-ignore -->
					{#if typeof seg === 'string'}<span class="plain">{seg}</span>{:else}<button type="button" class:on={seg[1] === selected} aria-pressed={seg[1] === selected} onclick={() => (chosen = seg[1])}>{seg[0]}</button>{/if}
				{/each}
			</div>
		{/each}
	</div>
	<p class="explain" aria-live="polite">{explanations[selected][lang]}</p>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.label {
		margin: 0;
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--ink-2);
	}
	.query {
		margin: 0;
		font: 0.88rem var(--mono);
		white-space: pre-wrap;
	}
	.plan {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 0.5rem 0.6rem;
		background: var(--surface-2);
	}
	.line {
		font: 0.85rem var(--mono);
		white-space: pre;
		line-height: 1.9;
	}
	button {
		font: inherit;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 0 0.15rem;
		cursor: pointer;
		white-space: pre;
	}
	button:hover {
		border-color: var(--accent);
	}
	button.on {
		background: color-mix(in srgb, var(--accent) 20%, var(--surface));
		border-color: var(--accent);
	}
	.explain {
		margin: 0.25rem 0 0;
		hyphens: manual; /* the text names plan parts such as customers_pkey */
		padding: 0.5rem 0.75rem;
		border-left: 3px solid var(--accent);
		background: color-mix(in srgb, var(--accent) 8%, transparent);
	}
	.note {
		margin: 0;
		font-size: 0.9rem;
		color: var(--ink-2);
	}
</style>
