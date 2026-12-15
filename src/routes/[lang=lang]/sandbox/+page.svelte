<!--
	Free practice on the whole bookshop database ('sandbox', a browser database of its own):
	editor, schema browser and a query history kept in localStorage.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import SqlPanel, { type RunEvent } from '#lib/editor/SqlPanel.svelte';
	import PageMeta from '#lib/ui/PageMeta.svelte';
	import SchemaDiagram from '#lib/viz/SchemaDiagram.svelte';
	import { t } from '#lib/i18n/index.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';
	import { dialectNames, isDialect, type Dialect } from '#lib/sql/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lang = $derived(data.lang);

	interface Entry {
		sql: string;
		dialect: Dialect;
		ok: boolean;
	}
	const KEY = 'sql-sandbox-history';
	const MAX = 50;

	let panel = $state<SqlPanel>();
	let history = $state<Entry[]>([]);
	let selected = $state<string | null>('books');
	const table = $derived(bookshop.find((x) => x.name === selected) ?? null);

	onMount(() => {
		try {
			const stored = JSON.parse(localStorage.getItem(KEY) ?? '[]');
			if (Array.isArray(stored))
				history = stored.filter(
					(e): e is Entry =>
						typeof e?.sql === 'string' && isDialect(e.dialect) && typeof e.ok === 'boolean'
				);
		} catch {
			// Unreadable entry: start with an empty history.
		}
	});

	function save() {
		try {
			localStorage.setItem(KEY, JSON.stringify(history));
		} catch {
			// Storage unavailable: the history lasts for this page view.
		}
	}

	function onran({ sql, dialect, outcome }: RunEvent) {
		const text = sql.trim();
		if (!text) return;
		const entry = { sql: text, dialect, ok: outcome.ok };
		history = [entry, ...history.filter((e) => e.sql !== text)].slice(0, MAX);
		save();
	}

	function clear() {
		history = [];
		save();
	}
</script>

<PageMeta
	title={`${t(lang, 'sandbox.title')} – SQLLab101`}
	description={t(lang, 'sandbox.intro')}
	{lang}
/>

<div class="page">
	<h1>{t(lang, 'sandbox.title')}</h1>
	<p class="lead">{t(lang, 'sandbox.intro')}</p>

	<SqlPanel bind:this={panel} snippet="SELECT * FROM books;" db="sandbox" lines={8} {onran} />

	<div class="below">
		<section class="schema" aria-labelledby="schema-h">
			<h2 id="schema-h">{t(lang, 'sandbox.schema')}</h2>
			<div class="panel diagram">
				<SchemaDiagram label={t(lang, 'sandbox.diagram')} bind:selected />
			</div>
			{#if table}
				<div class="table-info">
					<p>
						<strong>{table.name}</strong>: {table.description[lang]}
						{t(lang, 'sandbox.rows', { n: table.rows.length })}.
					</p>
					<button class="button" onclick={() => panel?.setQuery(`SELECT * FROM ${table.name};`)}>
						{t(lang, 'sandbox.query')}
					</button>
				</div>
			{:else}
				<p class="muted">{t(lang, 'sandbox.schemaHint')}</p>
			{/if}
		</section>

		<section class="history" aria-labelledby="history-h">
			<div class="history-head">
				<h2 id="history-h">{t(lang, 'sandbox.history')}</h2>
				{#if history.length}
					<button class="button small" onclick={clear}>{t(lang, 'sandbox.clearHistory')}</button>
				{/if}
			</div>
			{#if history.length}
				<ol>
					{#each history as e (e.sql)}
						<li>
							<button class="entry" onclick={() => panel?.setQuery(e.sql)}>
								<code>{e.sql}</code>
								<small>
									{dialectNames[e.dialect]}
									{#if !e.ok}<span class="failed">· {t(lang, 'sandbox.failed')}</span>{/if}
								</small>
							</button>
						</li>
					{/each}
				</ol>
			{:else}
				<p class="muted">{t(lang, 'sandbox.historyEmpty')}</p>
			{/if}
		</section>
	</div>
</div>

<style>
	.page {
		max-width: 1100px;
	}
	h1 {
		margin: 0.25rem 0 0.5rem;
	}
	.lead {
		font-size: 1.05rem;
		color: var(--ink-2);
		max-width: var(--content-width);
	}
	h2 {
		font-size: 1.1rem;
		margin: 0 0 0.6rem;
	}
	.below {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: 1.5rem;
		align-items: start;
	}
	@media (max-width: 1000px) {
		.below {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.diagram {
		padding: 0.5rem;
	}
	.table-info {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
	}
	.table-info p {
		margin: 0.75rem 0;
		color: var(--ink-2);
	}
	.table-info strong {
		color: var(--ink);
		font-family: var(--mono);
	}
	.muted {
		color: var(--muted);
	}
	.history-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
	}
	.history ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.4rem;
		max-height: 32rem;
		overflow-y: auto;
	}
	.entry {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		width: 100%;
		text-align: left;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.entry:hover {
		border-color: var(--accent);
	}
	.entry code {
		font: 0.82rem var(--mono);
		padding: 0;
		background: none;
		box-shadow: none;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.entry small {
		color: var(--muted);
	}
	.failed {
		color: var(--critical);
	}
	.button {
		font: 600 0.9rem var(--font);
		padding: 0.45rem 0.9rem;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.button:hover {
		border-color: var(--accent);
	}
	.button.small {
		font-size: 0.82rem;
		padding: 0.25rem 0.6rem;
	}
</style>
