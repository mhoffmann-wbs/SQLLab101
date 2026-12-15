<!--
	Two sessions on the same bookshop, side by side, in three scenarios around the last two copies of
	Bread and Time. Each step runs one statement of A or B; below, what each session sees. Who waits
	(PostgreSQL, MySQL: row locks) or is refused (SQLite: one writer at a time) follows the dialect
	switch. The views come from the session model, checked against the engines in transactions.test.ts.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';
	import { formatCell } from '#lib/viz/format.ts';
	import SessionView from '../SessionView.svelte';
	import StepControls from '../StepControls.svelte';
	import { look, play, type MoveState, type Move } from '../sessions.ts';
	import { probes, scenarios } from './scenarios.ts';

	type Id = 'hidden' | 'lost' | 'atomic';
	type Family = 'rows' | 'sqlite';

	const text = {
		en: {
			pick: 'Scenario',
			names: {
				hidden: 'Not yet committed',
				lost: 'Read, then write',
				atomic: 'Let the database count'
			} as Record<Id, string>,
			session: (w: string) => `Session ${w}`,
			book: 'book 7',
			waits: 'waits…',
			locked: 'error: database is locked',
			changed: (n: number) => (n === 1 ? '1 row changed' : `${n} rows changed`),
			start:
				'Two sessions, A and B, work on the same bookshop. Press Next to run the first statement.',
			waitsSay:
				'B has to wait: A changed this row and holds a lock on it until its transaction ends. B’s UPDATE just hangs.',
			lockedSay:
				'SQLite refuses B’s change right away: database is locked. Only one session can write at a time, and A is writing. B rolls back and has to try again.',
			resumesSay:
				'A’s COMMIT releases the lock, and B’s waiting UPDATE goes through, on the data A has just committed.',
			end: {
				hidden: {
					rows: 'B never saw A’s change before the COMMIT, and saw it right after. No dialect shows anyone data that isn’t committed.',
					sqlite:
						'B never saw A’s change before the COMMIT, and saw it right after. No dialect shows anyone data that isn’t committed.'
				},
				lost: {
					rows: 'Two copies were sold, but the stock is 1, not 0. Both read 2 and wrote 2 − 1: B’s UPDATE overwrote A’s. This is a lost update, and transactions alone don’t prevent it.',
					sqlite:
						'The stock ends at 0, but only because B had to start over and read again. SQLite’s single writer turned the conflict into an error, and B had to handle it.'
				},
				atomic: {
					rows: 'The stock is 0: B’s UPDATE waited and then computed stock − 1 on A’s committed value. Let the database do the arithmetic, and no update gets lost.',
					sqlite:
						'The stock is 0: B was refused once, then its stock − 1 ran on A’s committed value. Let the database do the arithmetic, and no update gets lost.'
				}
			} as Record<Id, Record<Family, string>>
		},
		de: {
			pick: 'Szenario',
			names: {
				hidden: 'Noch nicht gespeichert',
				lost: 'Lesen, dann schreiben',
				atomic: 'Die Datenbank rechnen lassen'
			} as Record<Id, string>,
			session: (w: string) => `Sitzung ${w}`,
			book: 'Buch 7',
			waits: 'wartet …',
			locked: 'Fehler: database is locked',
			changed: (n: number) => (n === 1 ? '1 Zeile geändert' : `${n} Zeilen geändert`),
			start:
				'Zwei Sitzungen, A und B, arbeiten mit demselben Buchladen. Mit „Weiter“ läuft die erste Anweisung.',
			waitsSay:
				'B muss warten: A hat diese Zeile geändert und hält eine Sperre darauf, bis seine Transaktion endet. Bs UPDATE hängt einfach.',
			lockedSay:
				'SQLite lehnt Bs Änderung sofort ab: database is locked. Nur eine Sitzung kann gleichzeitig schreiben, und A schreibt gerade. B rollt zurück und muss es noch einmal versuchen.',
			resumesSay:
				'As COMMIT gibt die Sperre frei, und Bs wartendes UPDATE läuft durch, auf den Daten, die A gerade gespeichert hat.',
			end: {
				hidden: {
					rows: 'B hat As Änderung vor dem COMMIT nie gesehen und direkt danach schon. Kein Dialekt zeigt jemandem Daten, die nicht gespeichert sind.',
					sqlite:
						'B hat As Änderung vor dem COMMIT nie gesehen und direkt danach schon. Kein Dialekt zeigt jemandem Daten, die nicht gespeichert sind.'
				},
				lost: {
					rows: 'Zwei Exemplare wurden verkauft, aber der Bestand ist 1, nicht 0. Beide haben 2 gelesen und 2 − 1 geschrieben: Bs UPDATE hat das von A überschrieben. Das ist ein verlorenes Update, und Transaktionen allein verhindern es nicht.',
					sqlite:
						'Der Bestand endet bei 0, aber nur, weil B von vorn anfangen und neu lesen musste. SQLites einzelner Schreiber hat den Konflikt in einen Fehler verwandelt, und B musste ihn behandeln.'
				},
				atomic: {
					rows: 'Der Bestand ist 0: Bs UPDATE hat gewartet und dann stock − 1 auf As gespeichertem Wert berechnet. Lass die Datenbank rechnen, dann geht kein Update verloren.',
					sqlite:
						'Der Bestand ist 0: B wurde einmal abgelehnt, dann lief sein stock − 1 auf As gespeichertem Wert. Lass die Datenbank rechnen, dann geht kein Update verloren.'
				}
			} as Record<Id, Record<Family, string>>
		}
	};
	const s = $derived(text[currentLang()]);

	let id = $state<Id>('hidden');
	let step = $state(0);
	const family = $derived<Family>(dialect.current === 'sqlite' ? 'sqlite' : 'rows');
	const moves = $derived(scenarios.find((x) => x.id === id)!.moves[dialect.current]);
	const states = $derived(play(moves, dialect.current));

	// A new scenario or dialect starts from the beginning.
	$effect(() => {
		void moves;
		step = 0;
	});

	const now = $derived<MoveState | null>(step ? states[step - 1] : null);
	const views = $derived(now ? now.views : { A: bookshop, B: bookshop });

	function tables(who: 'A' | 'B') {
		const mine = look(probes[0], views[who], dialect.current);
		const other = look(probes[0], views[who === 'A' ? 'B' : 'A'], dialect.current);
		return [
			{
				label: s.book,
				shown: mine,
				differs: JSON.stringify(mine.rows) !== JSON.stringify(other.rows)
			}
		];
	}

	/** What a move that has run returned, as a short note. */
	function outcome(m: Move, st: MoveState): string {
		if (m.waits) return s.waits;
		if (m.locked) return s.locked;
		if (st.affected !== undefined) return s.changed(st.affected);
		if (st.result)
			return `→ ${st.result.rows.map((r) => r.map((c) => formatCell(c)).join(', ')).join('; ')}`;
		return '';
	}

	/** A move that waited and is still waiting at this step. */
	const waiting = $derived(
		moves.findIndex(
			(m, i) => m.waits && i < step && !moves.slice(i + 1, step).some((n) => n.resumes)
		)
	);

	const say = $derived.by(() => {
		if (step === 0) return s.start;
		const m = moves[step - 1];
		if (step === moves.length) return s.end[id][family];
		if (m.waits) return s.waitsSay;
		if (m.locked) return s.lockedSay;
		if (m.resumes) return s.resumesSay;
		return '';
	});
</script>

<div class="panel lesson">
	<SegmentedControl
		label={s.pick}
		options={(['hidden', 'lost', 'atomic'] as Id[]).map((v) => ({ value: v, label: s.names[v] }))}
		bind:value={id}
	/>

	<div class="timeline" role="table" aria-label={`${s.session('A')} / ${s.session('B')}`}>
		<div class="row head" role="row">
			<span role="columnheader">{s.session('A')}</span>
			<span role="columnheader">{s.session('B')}</span>
		</div>
		{#each moves as m, i (i)}
			<div
				class="row"
				class:done={i < step}
				class:current={i === step - 1}
				class:waiting={i === waiting}
				role="row"
			>
				{#each ['A', 'B'] as const as w (w)}
					<span class="cell" role="cell">
						{#if m.who === w}
							<code>{m.sql}</code>
							{#if i < step}
								<span class="out" class:bad={m.locked}>{outcome(m, states[i])}</span>
							{/if}
						{/if}
					</span>
				{/each}
			</div>
		{/each}
	</div>

	<StepControls bind:step count={moves.length} />

	<p class="say" aria-live="polite">{say}</p>

	<div class="sessions">
		<SessionView title={s.session('A')} open={now?.open.A ?? false} tables={tables('A')} />
		<SessionView title={s.session('B')} open={now?.open.B ?? false} tables={tables('B')} />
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
	.timeline {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		padding: 0.1rem 0.35rem;
		border-radius: 4px;
		color: var(--ink-2);
	}
	.row.head {
		font-weight: 700;
		color: var(--ink);
		border-bottom: 1px solid var(--border);
	}
	.row.done {
		color: var(--ink);
	}
	.row.current {
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
	.row.waiting {
		background: color-mix(in srgb, var(--series-2) 14%, transparent);
	}
	.cell {
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.1rem 0.5rem;
		align-items: baseline;
	}
	code {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		font: 0.82rem var(--mono);
		color: inherit;
		background: none;
	}
	.out {
		font: 600 0.78rem var(--font);
	}
	.out.bad {
		color: var(--critical);
	}
	.say {
		margin: 0;
		min-height: 3em;
	}
	.sessions {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0.75rem;
	}
</style>
