<!--
	Placing an order in a transaction, one statement at a time: what you see in your session next to
	what everyone else sees. You pick how it ends (COMMIT or ROLLBACK). The views come from the
	session model (sessions.ts), which transactions.test.ts replays on the real engines.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';
	import SessionView from '../SessionView.svelte';
	import StepControls from '../StepControls.svelte';
	import { look, play } from '../sessions.ts';
	import { ends, movesFor, probes } from './scenarios.ts';

	const text = {
		en: {
			you: 'You',
			others: 'Everyone else',
			end: 'End with',
			labels: ['order 19', 'its items', 'book 7'],
			say: [
				'Nothing has run yet. Both sides see the same data: no order 19, and two copies of Bread and Time in stock.',
				'BEGIN starts a transaction. From now on, your changes stay private until you end it.',
				'The new order exists, but only for you. Everyone else still sees no order 19.',
				'The order item is only in your view, too.',
				'You see one copy left; everyone else still sees two. Nothing is saved yet: if the connection broke now, all three changes would be gone.'
			],
			COMMIT:
				'COMMIT saves all three changes at once. Now everyone sees the order, its item and one copy in stock.',
			ROLLBACK:
				'ROLLBACK throws all three changes away. You see the original data again, as if nothing had happened.'
		},
		de: {
			you: 'Du',
			others: 'Alle anderen',
			end: 'Beenden mit',
			labels: ['Bestellung 19', 'ihre Positionen', 'Buch 7'],
			say: [
				'Noch ist nichts gelaufen. Beide Seiten sehen dieselben Daten: keine Bestellung 19 und zwei Exemplare von Bread and Time auf Lager.',
				'BEGIN beginnt eine Transaktion. Ab jetzt bleiben deine Änderungen privat, bis du sie beendest.',
				'Die neue Bestellung gibt es, aber nur für dich. Alle anderen sehen weiterhin keine Bestellung 19.',
				'Auch die Bestellposition steht nur in deiner Sicht.',
				'Du siehst noch ein Exemplar, alle anderen sehen zwei. Gespeichert ist noch nichts: Bräche die Verbindung jetzt ab, wären alle drei Änderungen verloren.'
			],
			COMMIT:
				'COMMIT speichert alle drei Änderungen auf einmal. Jetzt sehen alle die Bestellung, ihre Position und ein Exemplar auf Lager.',
			ROLLBACK:
				'ROLLBACK verwirft alle drei Änderungen. Du siehst wieder die ursprünglichen Daten, als wäre nichts geschehen.'
		}
	};
	const s = $derived(text[currentLang()]);

	let end = $state<(typeof ends)[number]>('COMMIT');
	/** How many statements have run (0 = none). */
	let step = $state(0);

	const moves = $derived(movesFor(end));
	const states = $derived(play(moves, dialect.current));
	const views = $derived(step === 0 ? { A: bookshop, B: bookshop } : states[step - 1].views);
	const open = $derived(step > 0 && states[step - 1].open.A);

	function tables(who: 'A' | 'B') {
		return probes.map((q, i) => {
			const mine = look(q, views[who], dialect.current);
			const other = look(q, views[who === 'A' ? 'B' : 'A'], dialect.current);
			return {
				label: s.labels[i],
				shown: mine,
				differs: JSON.stringify(mine.rows) !== JSON.stringify(other.rows)
			};
		});
	}

	const say = $derived(step < moves.length ? s.say[step] : s[end]);
</script>

<div class="panel lesson">
	<ol class="script">
		{#each moves as m, i (i)}
			<li class:done={i < step} class:current={i === step - 1}>
				{#if i === moves.length - 1}
					<span class="end">
						<SegmentedControl
							label={s.end}
							options={ends.map((e) => ({ value: e, label: e }))}
							bind:value={end}
						/>
					</span>
				{:else}
					<code>{m.sql}</code>
				{/if}
			</li>
		{/each}
	</ol>

	<StepControls bind:step count={moves.length} />

	<p class="say" aria-live="polite">{say}</p>

	<div class="sessions">
		<SessionView title={s.you} {open} tables={tables('A')} />
		<SessionView title={s.others} open={false} tables={tables('B')} />
	</div>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.script {
		margin: 0;
		padding-left: 1.6rem;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		font-size: 0.85rem;
	}
	.script li {
		color: var(--ink-2);
		padding: 0.1rem 0.35rem;
		border-radius: 4px;
	}
	.script li.done {
		color: var(--ink);
	}
	.script li.current {
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
	code {
		white-space: pre-wrap;
		font: 0.85rem var(--mono);
		color: inherit;
		background: none;
	}
	.say {
		margin: 0;
		min-height: 3em;
	}
	.sessions {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 0.75rem;
	}
</style>
