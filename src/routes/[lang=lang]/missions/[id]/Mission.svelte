<!--
	One mission: story, goals, editor, feedback after each run, hints, solution, restart.
	The mission runs on its own browser database ('mission'). Before the first query on an engine,
	that database is reset and every goal's reference query runs on it; your results are compared
	with those (missions/check.ts). State goals (missions that change data) get their reference on
	the 'scratch' database, and after each run their check query runs on your mission database.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import SqlPanel, { type RunEvent } from '#lib/editor/SqlPanel.svelte';
	import RichText from '#lib/ui/RichText.svelte';
	import { t, type Lang } from '#lib/i18n/index.ts';
	import {
		changesData,
		feedback,
		isStateGoal,
		reachedGoals,
		reachedStates,
		referenceScript,
		solutionOf,
		type Expected,
		type Feedback
	} from '#lib/missions/check.ts';
	import { progress } from '#lib/missions/progress.svelte.ts';
	import type { Mission } from '#lib/missions/types.ts';
	import { missionHref, missionsHref } from '#lib/paths.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { textFor } from '#lib/sql/dialects/snippet.ts';
	import { resetDatabase, runSql } from '#lib/sql/engines/client.ts';
	import type { Runnable, StatementResult } from '#lib/sql/types.ts';

	let { mission, next, lang }: { mission: Mission; next?: Mission; lang: Lang } = $props();

	let panel = $state<SqlPanel>();
	let hintsShown = $state(0);
	let showSolution = $state(false);
	let message = $state<
		| { kind: 'reached'; goals: string[] }
		| { kind: 'feedback'; feedback: Feedback | null }
		| { kind: 'restarted' }
		| { kind: 'uncommitted' }
		| null
	>(null);

	// Reference results per engine, computed on a freshly reset mission database.
	let expected: Partial<Record<Runnable, Expected>> = {};
	// Set when one of your statements changed the data or the tables: goals compare with the
	// original data, so the feedback then points to "Restart mission" (unless changing the data is
	// what the mission asks for).
	let changed = $state(false);
	const stateGoals = $derived(mission.goals.filter(isStateGoal));

	onMount(() => progress.load());

	const reached = $derived(progress.goals(mission.id));
	const complete = $derived(progress.isComplete(mission));

	async function prepare(target: Runnable) {
		if (expected[target]) return;
		await resetDatabase(target, 'mission');
		const results: Expected = {};
		for (const g of mission.goals) {
			if (isStateGoal(g)) continue;
			const outcome = await runSql(target, textFor(g.query, target), 'mission');
			if (outcome.ok && outcome.results[0]) results[g.id] = outcome.results[0];
		}
		for (const g of mission.goals.filter(isStateGoal)) {
			const script = referenceScript(mission.goals, g, target);
			const outcome = await runSql(target, script, 'scratch', { fresh: true });
			const last = outcome.ok ? outcome.results.filter((r) => r.columns.length).at(-1) : undefined;
			if (last) results[g.id] = last;
		}
		expected[target] = results;
	}

	// The check query of every open state goal, run on your mission database.
	async function checkStates(on: Runnable): Promise<Record<string, StatementResult>> {
		const checks: Record<string, StatementResult> = {};
		for (const g of stateGoals) {
			if (reached.includes(g.id)) continue;
			const outcome = await runSql(on, textFor(g.query, on), 'mission');
			if (outcome.ok && outcome.results[0]) checks[g.id] = outcome.results[0];
		}
		return checks;
	}

	async function onran({ outcome, ranOn }: RunEvent) {
		if (!outcome.ok) {
			message = null;
			return;
		}
		if (changesData(outcome.results)) changed = true;
		const exp = expected[ranOn] ?? {};
		const hit = reachedGoals(mission.goals, outcome.results, exp, ranOn);
		// Changes in a transaction that is still open (or failed) aren't done yet: state goals wait
		// for COMMIT.
		const uncommitted = outcome.transaction === 'open' || outcome.transaction === 'failed';
		if (stateGoals.length && !uncommitted)
			hit.push(...reachedStates(mission.goals, await checkStates(ranOn), exp, ranOn));
		const fresh = hit.filter((id) => !reached.includes(id));
		progress.reach(mission.id, hit);
		if (fresh.length) {
			message = { kind: 'reached', goals: fresh };
			return;
		}
		// Once every goal is reached, the success box says it all.
		const open = mission.goals.filter((g) => !progress.goals(mission.id).includes(g.id));
		if (uncommitted && open.some(isStateGoal)) {
			message = { kind: 'uncommitted' };
			return;
		}
		message = open.length
			? { kind: 'feedback', feedback: feedback(open, outcome.results, exp, ranOn) }
			: null;
	}

	function restart() {
		progress.restart(mission.id);
		expected = {};
		changed = false;
		hintsShown = 0;
		showSolution = false;
		message = { kind: 'restarted' };
	}

	const label = (id: string) => mission.goals.find((g) => g.id === id)?.label[lang] ?? id;

	function feedbackText(f: Feedback | null): string {
		if (!f) return t(lang, 'missions.feedbackNone');
		if (f.kind === 'noResult') return t(lang, 'missions.feedbackNoResult');
		const goal = f.goal.label[lang];
		if (f.kind === 'state')
			return t(lang, f.changed ? 'missions.feedbackState' : 'missions.feedbackStateOpen', { goal });
		if (f.kind === 'columns' && f.names && f.expected === f.actual)
			return t(lang, 'missions.feedbackNames', { goal, names: f.names.join(', ') });
		if (f.kind === 'columns')
			return t(lang, 'missions.feedbackColumns', { goal, expected: f.expected, actual: f.actual });
		if (f.kind === 'rowCount')
			return t(lang, 'missions.feedbackRowCount', { goal, expected: f.expected, actual: f.actual });
		if (f.kind === 'order') return t(lang, 'missions.feedbackOrder', { goal });
		return t(lang, 'missions.feedbackRows', { goal });
	}
</script>

<div class="story">
	<RichText text={mission.story[lang]} />
</div>

<section aria-labelledby="goals-h">
	<h2 id="goals-h">{t(lang, 'missions.goals')}</h2>
	<ul class="goals">
		{#each mission.goals as g (g.id)}
			{@const done = reached.includes(g.id)}
			<li class:done>
				<span class="check" aria-hidden="true">{done ? '✓' : ''}</span>
				<span>
					<RichText text={g.label[lang]} inline />
					<span class="visually-hidden">
						({t(lang, done ? 'missions.goalDone' : 'missions.goalOpen')})
					</span>
				</span>
			</li>
		{/each}
	</ul>
</section>

<SqlPanel
	bind:this={panel}
	snippet={mission.start}
	db="mission"
	lines={4}
	{prepare}
	{onran}
	onreset={() => {
		expected = {};
		changed = false;
	}}
>
	{#snippet status()}
		<div class="messages" aria-live="polite">
			{#if message?.kind === 'reached'}
				<p class="msg reached">
					<span aria-hidden="true">✓</span>
					<RichText
						inline
						text={message.goals.length === 1
							? t(lang, 'missions.reached', { goal: label(message.goals[0]) })
							: t(lang, 'missions.reachedMany', { n: message.goals.length })}
					/>
				</p>
			{:else if message?.kind === 'feedback'}
				<p class="msg hint">
					<RichText inline text={feedbackText(message.feedback)} />
					{#if changed && !stateGoals.length}{t(lang, 'missions.changed')}{/if}
				</p>
			{:else if message?.kind === 'uncommitted'}
				<p class="msg hint">{t(lang, 'missions.uncommitted')}</p>
			{:else if message?.kind === 'restarted'}
				<p class="msg">{t(lang, 'missions.restartDone')}</p>
			{/if}
		</div>
	{/snippet}
</SqlPanel>

<div class="after" aria-live="polite">
	{#if complete}
		<div class="success panel">
			<h2>{t(lang, 'missions.success')}</h2>
			<RichText text={mission.success[lang]} />
			{#if next}
				<a class="button primary" href={missionHref(lang, next.id)}>
					{t(lang, 'missions.next', { title: next.title[lang] })} →
				</a>
			{:else}
				<a class="button" href={missionsHref(lang)}>{t(lang, 'missions.allDone')}</a>
			{/if}
		</div>
	{/if}
</div>

<section aria-labelledby="hints-h">
	<h2 id="hints-h">{t(lang, 'missions.hints')}</h2>
	{#if hintsShown}
		<ol class="hints">
			{#each mission.hints.slice(0, hintsShown) as h, i (i)}
				<li><RichText text={h[lang]} inline /></li>
			{/each}
		</ol>
	{/if}
	<div class="actions">
		{#if hintsShown < mission.hints.length}
			<button class="button" onclick={() => hintsShown++}>
				{t(lang, hintsShown ? 'missions.anotherHint' : 'missions.hint', {
					shown: hintsShown,
					n: mission.hints.length
				})}
			</button>
		{/if}
		<button
			class="button"
			aria-expanded={showSolution}
			onclick={() => (showSolution = !showSolution)}
		>
			{t(lang, showSolution ? 'missions.hideSolution' : 'missions.solution')}
		</button>
		<button class="button" onclick={restart}>{t(lang, 'missions.restart')}</button>
	</div>
	{#if showSolution}
		<ol class="solution">
			{#each mission.goals as g (g.id)}
				{@const text = textFor(solutionOf(g), dialect.current)}
				<li>
					<p><RichText text={g.label[lang]} inline /></p>
					<pre>{text}</pre>
					<button class="button small" onclick={() => panel?.setQuery(text)}>
						{t(lang, 'missions.useQuery')}
					</button>
				</li>
			{/each}
		</ol>
	{/if}
</section>

<style>
	.story :global(p) {
		font-size: 1.05rem;
	}
	h2 {
		font-size: 1.1rem;
		margin: 1.75rem 0 0.6rem;
	}
	.goals {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.4rem;
	}
	.goals li {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
	}
	.check {
		flex: none;
		display: inline-grid;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		border: 2px solid var(--border);
		font-size: 0.8rem;
		font-weight: 700;
		transform: translateY(0.2rem);
	}
	.done .check {
		border-color: var(--good);
		background: var(--good);
		color: var(--page);
	}
	.messages:empty {
		display: none;
	}
	.after:empty {
		display: none;
	}
	.msg {
		margin: 0;
		padding: 0.5rem 0.8rem;
		border-left: 3px solid var(--border);
		background: var(--surface-2);
	}
	.msg.reached {
		border-left-color: var(--good);
		background: color-mix(in srgb, var(--good) 10%, transparent);
		font-weight: 600;
	}
	.msg.hint {
		border-left-color: var(--series-2);
		background: color-mix(in srgb, var(--series-2) 8%, transparent);
	}
	.success {
		padding: 1rem 1.2rem;
		border-color: var(--good);
	}
	.success h2 {
		margin-top: 0;
	}
	.actions {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.button {
		display: inline-block;
		font: 600 0.9rem var(--font);
		padding: 0.45rem 0.9rem;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
		text-decoration: none;
	}
	.button:hover {
		border-color: var(--accent);
	}
	.button.primary {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
	.button.small {
		font-size: 0.82rem;
		padding: 0.25rem 0.6rem;
	}
	.hints {
		margin: 0 0 0.75rem;
		padding-left: 1.4rem;
		display: grid;
		gap: 0.4rem;
	}
	.solution {
		margin: 1rem 0 0;
		padding-left: 1.4rem;
		display: grid;
		gap: 1rem;
	}
	.solution p {
		margin: 0 0 0.3rem;
	}
	.solution pre {
		margin: 0 0 0.4rem;
		padding: 0.5rem 0.75rem;
		white-space: pre-wrap;
		font: 0.88rem var(--mono);
		background: var(--surface-2);
		border-radius: 6px;
	}
</style>
