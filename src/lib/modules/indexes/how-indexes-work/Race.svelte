<!--
	The same lookup in 200,000 rows, timed on the real engine before and after CREATE INDEX. Runs on the
	scratch database: the first job builds the table on fresh data, the next ones run one statement
	each, so every time is that statement alone. Each lookup runs five times and the fastest counts.
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { runSql } from '#lib/sql/engines/client.ts';
	import { dialectNames, type Runnable } from '#lib/sql/types.ts';
	import { raceBuild, raceCount, raceIndex, raceQuery, raceRows } from './panels.ts';

	const text = {
		en: {
			start: 'Start the race',
			again: 'Race again',
			build: (n: string) => `Build the table: ${n} visits`,
			without: 'Lookup without an index (full scan)',
			index: 'CREATE INDEX on seconds',
			with: 'The same lookup with the index',
			waiting: 'waiting',
			running: 'running…',
			found: (n: number) => `found ${n} visits`,
			faster: (x: string) => `With the index, the lookup was about ${x} times faster.`,
			same: 'Both lookups found the same visits: an index never changes the result, only the speed.',
			mysql: 'MySQL doesn’t run in the browser, so the race runs on PostgreSQL.',
			engine: (e: string) =>
				`Runs on ${e} in your browser. Each lookup runs five times; the fastest counts.`,
			error: 'Error'
		},
		de: {
			start: 'Rennen starten',
			again: 'Noch einmal',
			build: (n: string) => `Tabelle bauen: ${n} Besuche`,
			without: 'Suche ohne Index (Full Scan)',
			index: 'CREATE INDEX auf seconds',
			with: 'Dieselbe Suche mit dem Index',
			waiting: 'wartet',
			running: 'läuft…',
			found: (n: number) => `${n} Besuche gefunden`,
			faster: (x: string) => `Mit dem Index war die Suche etwa ${x}-mal schneller.`,
			same: 'Beide Suchen fanden dieselben Besuche: Ein Index ändert nie das Ergebnis, nur die Geschwindigkeit.',
			mysql: 'MySQL läuft nicht im Browser, daher läuft das Rennen auf PostgreSQL.',
			engine: (e: string) =>
				`Läuft auf ${e} in deinem Browser. Jede Suche läuft fünfmal, die schnellste zählt.`,
			error: 'Fehler'
		}
	};
	const lang = $derived(currentLang());
	const s = $derived(text[lang]);
	const target = $derived<Runnable>(dialect.current === 'mysql' ? 'postgres' : dialect.current);

	type Phase = 'build' | 'without' | 'index' | 'with';
	const phases: Phase[] = ['build', 'without', 'index', 'with'];
	let ms = $state<Partial<Record<Phase, number>>>({});
	let found = $state<Partial<Record<Phase, number>>>({});
	let current = $state<Phase | null>(null);
	let error = $state('');
	let ranOn = $state<Runnable | null>(null);

	async function exec(sql: string, fresh = false) {
		const out = await runSql(target, sql, 'scratch', { fresh });
		if (!out.ok) throw new Error(out.error);
		return out;
	}

	async function lookup(phase: Phase) {
		current = phase;
		let best = Infinity;
		for (let i = 0; i < 5; i++) {
			const out = await exec(raceQuery);
			best = Math.min(best, out.ms);
			found[phase] = Number(out.results[0].rows[0][0]);
		}
		ms[phase] = best;
	}

	async function race() {
		ms = {};
		found = {};
		error = '';
		ranOn = target;
		try {
			current = 'build';
			ms.build = (await exec(raceBuild, true)).ms;
			await lookup('without');
			current = 'index';
			ms.index = (await exec(raceIndex)).ms;
			await lookup('with');
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		}
		current = null;
	}

	const num = (n: number) => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
	// The browser's timer is coarse: a lookup under 0.05 ms would read "0 ms".
	const time = (v: number) =>
		v < 0.05
			? `< ${(0.1).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')} ms`
			: `${v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: v < 10 ? 1 : 0 })} ms`;
	const label = (p: Phase) =>
		p === 'build'
			? s.build(num(raceRows))
			: p === 'without'
				? s.without
				: p === 'index'
					? s.index
					: s.with;
	const slowest = $derived(Math.max(ms.without ?? 0, ms.with ?? 0, 0.001));
	const done = $derived(ms.with !== undefined && ms.without !== undefined);
	const factor = $derived(done ? ms.without! / Math.max(ms.with!, 0.1) : 0);
</script>

<div class="panel race">
	<pre class="sql">{raceQuery}</pre>
	<div class="actions">
		<button class="primary" onclick={race} disabled={current !== null}>
			▶ {ms.build === undefined ? s.start : s.again}
		</button>
		<span class="hint">{s.engine(dialectNames[target])}</span>
	</div>
	{#if dialect.current === 'mysql'}<p class="note">{s.mysql}</p>{/if}

	<ol class="phases" aria-live="polite">
		{#each phases as p (p)}
			{@const v = ms[p]}
			<li class:lookup={p === 'without' || p === 'with'}>
				<span class="what">{label(p)}</span>
				<span class="ms">
					{#if v !== undefined}{time(v)}{:else if current === p}{s.running}{:else}{s.waiting}{/if}
				</span>
				{#if (p === 'without' || p === 'with') && v !== undefined}
					<span
						class="bar"
						class:fast={p === 'with'}
						style:width="{Math.max(0.5, (v / slowest) * 100)}%"
					></span>
					{#if found[p] !== undefined}<span class="found">{s.found(found[p]!)}</span>{/if}
				{/if}
			</li>
		{/each}
	</ol>

	{#if error}
		<div class="error" role="alert">
			<strong>{s.error} ({dialectNames[ranOn ?? target]})</strong>
			<pre>{error}</pre>
		</div>
	{:else if done}
		<p class="result">
			{s.faster(num(Math.round(factor)))}
			{#if found.with === raceCount && found.without === raceCount}{s.same}{/if}
		</p>
	{/if}
</div>

<style>
	.race {
		margin: 1.5rem 0;
		padding: 0.75rem 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.sql {
		margin: 0;
		padding: 0.5rem 0.75rem;
		font: 0.92rem var(--mono);
		white-space: pre-wrap;
		border: 1px solid var(--border);
		border-radius: 6px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.75rem;
		align-items: center;
	}
	.hint {
		color: var(--muted);
		font-size: 0.88rem;
	}
	button {
		font: 600 0.88rem var(--font);
		padding: 0.4rem 0.85rem;
		border-radius: 6px;
		border: 1px solid var(--accent-fill);
		background: var(--accent-fill);
		color: var(--accent-ink);
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.55;
		cursor: default;
	}
	.phases {
		margin: 0;
		padding-left: 1.3rem;
		display: grid;
		gap: 0.45rem;
	}
	.phases li {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.2rem 0.75rem;
		align-items: baseline;
	}
	.ms {
		font: 0.9rem var(--mono);
		color: var(--ink-2);
		text-align: right;
	}
	.bar {
		grid-column: 1 / -1;
		height: 0.7rem;
		border-radius: 3px;
		background: var(--series-1);
	}
	.bar.fast {
		background: var(--series-2);
	}
	.found {
		grid-column: 1 / -1;
		font-size: 0.85rem;
		color: var(--muted);
	}
	.note {
		margin: 0;
		font-size: 0.9rem;
		padding: 0.4rem 0.7rem;
		border-left: 3px solid var(--series-2);
		background: color-mix(in srgb, var(--series-2) 8%, transparent);
	}
	.result {
		margin: 0;
		font-weight: 600;
	}
	.error {
		border-left: 3px solid var(--critical);
		background: color-mix(in srgb, var(--critical) 8%, transparent);
		padding: 0.5rem 0.75rem;
	}
	.error pre {
		margin: 0.3rem 0 0;
		white-space: pre-wrap;
		font: 0.88rem var(--mono);
	}
</style>
