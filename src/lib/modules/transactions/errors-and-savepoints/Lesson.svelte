<!--
	One transaction with a failing statement in the middle, step by step: the state of the
	transaction (none, open, failed) and what each statement did. PostgreSQL takes the "failed" path,
	SQLite and MySQL stay open (follows the dialect switch). The outcomes come from flow.ts, which
	transactions.test.ts checks against the engines.
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { dialectNames, type TxState } from '#lib/sql/types.ts';
	import StepControls from '../StepControls.svelte';
	import { flows, type Status } from './flow.ts';
	import { flowStatements } from './panels.ts';

	const text = {
		en: {
			states: { none: 'No transaction', open: 'Open', failed: 'Failed' },
			pgOnly: 'PostgreSQL only',
			label: 'State of the transaction',
			status: { ok: 'done', error: 'error', refused: 'refused' } as Record<Status, string>,
			rolledBack: 'rolled back',
			say: {
				start: 'Before BEGIN, every statement would be saved on its own.',
				begin: 'BEGIN opens a transaction.',
				update:
					'The UPDATE takes one copy of Bread and Time: stock 1, for now only inside the transaction.',
				errorPg:
					'Order 18 already contains book 7, so the INSERT breaks the primary key of order_items. PostgreSQL marks the whole transaction as failed. The UPDATE before it is lost too.',
				errorOther: (d: string) =>
					`Order 18 already contains book 7, so the INSERT breaks the primary key of order_items. ${d} undoes only this INSERT. The transaction stays open, with the UPDATE in it.`,
				selectPg:
					'PostgreSQL refuses the SELECT: “current transaction is aborted”. It refuses every statement until the transaction ends.',
				selectOther: 'The SELECT runs and shows stock 1: the UPDATE is still there.',
				commitPg:
					'COMMIT can’t save a failed transaction. PostgreSQL rolls it back instead and answers ROLLBACK. The stock is 2 again.',
				commitOther: 'COMMIT saves the UPDATE: stock 1, and no second order item.'
			}
		},
		de: {
			states: { none: 'Keine Transaktion', open: 'Offen', failed: 'Gescheitert' },
			pgOnly: 'nur PostgreSQL',
			label: 'Zustand der Transaktion',
			status: { ok: 'ausgeführt', error: 'Fehler', refused: 'abgelehnt' } as Record<Status, string>,
			rolledBack: 'zurückgerollt',
			say: {
				start: 'Vor BEGIN würde jede Anweisung einzeln gespeichert.',
				begin: 'BEGIN öffnet eine Transaktion.',
				update:
					'Das UPDATE nimmt ein Exemplar von Bread and Time: Bestand 1, vorerst nur in der Transaktion.',
				errorPg:
					'Bestellung 18 enthält Buch 7 schon, also verletzt das INSERT den Primärschlüssel von order_items. PostgreSQL markiert die ganze Transaktion als gescheitert. Auch das UPDATE davor ist verloren.',
				errorOther: (d: string) =>
					`Bestellung 18 enthält Buch 7 schon, also verletzt das INSERT den Primärschlüssel von order_items. ${d} macht nur dieses INSERT rückgängig. Die Transaktion bleibt offen, mit dem UPDATE darin.`,
				selectPg:
					'PostgreSQL lehnt das SELECT ab: „current transaction is aborted“. Es lehnt jede Anweisung ab, bis die Transaktion endet.',
				selectOther: 'Das SELECT läuft und zeigt Bestand 1: Das UPDATE ist noch da.',
				commitPg:
					'COMMIT kann eine gescheiterte Transaktion nicht speichern. PostgreSQL rollt sie stattdessen zurück und antwortet mit ROLLBACK. Der Bestand ist wieder 2.',
				commitOther: 'COMMIT speichert das UPDATE: Bestand 1 und keine zweite Bestellposition.'
			}
		}
	};
	const s = $derived(text[currentLang()]);

	let step = $state(0);
	const pg = $derived(dialect.current === 'postgres');
	const flow = $derived(flows[pg ? 'postgres' : 'sqlite']);
	const tx = $derived<TxState>(step === 0 ? 'none' : flow[step - 1].after);

	const say = $derived.by(() => {
		const t = s.say;
		switch (step) {
			case 0:
				return t.start;
			case 1:
				return t.begin;
			case 2:
				return t.update;
			case 3:
				return pg ? t.errorPg : t.errorOther(dialectNames[dialect.current]);
			case 4:
				return pg ? t.selectPg : t.selectOther;
			default:
				return pg ? t.commitPg : t.commitOther;
		}
	});

	/** The chip after a statement that has run. */
	function chip(i: number): { status: Status; label: string } {
		const f = flow[i];
		// PostgreSQL's COMMIT of a failed transaction rolls back.
		if (pg && i === flowStatements.length - 1) return { status: 'refused', label: s.rolledBack };
		return { status: f.status, label: s.status[f.status] };
	}
</script>

<div class="panel lesson">
	<ol class="states" aria-label={s.label}>
		{#each ['none', 'open', 'failed'] as const as st (st)}
			<li class:current={tx === st} class:off={st === 'failed' && !pg}>
				{s.states[st]}
				{#if st === 'failed'}<small>{s.pgOnly}</small>{/if}
			</li>
		{/each}
	</ol>

	<ol class="script">
		{#each flowStatements as sql, i (i)}
			<li class:done={i < step} class:current={i === step - 1}>
				<code>{sql}</code>
				{#if i < step}
					{@const c = chip(i)}
					<span class="chip {c.status}">{c.label}</span>
				{/if}
			</li>
		{/each}
	</ol>

	<StepControls bind:step count={flowStatements.length} />

	<p class="say" aria-live="polite">{say}</p>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.states {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.states li {
		flex: 1 1 8rem;
		text-align: center;
		padding: 0.45rem 0.6rem;
		border: 2px solid var(--border);
		border-radius: 8px;
		font-weight: 600;
		display: flex;
		flex-direction: column;
		transition:
			background 0.2s,
			border-color 0.2s;
	}
	.states small {
		font-weight: 400;
		font-size: 0.75rem;
		color: var(--ink-2);
	}
	.states li.current {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 14%, transparent);
	}
	.states li.current:last-child {
		border-color: var(--critical);
		background: color-mix(in srgb, var(--critical) 12%, transparent);
	}
	.states li.off {
		border-style: dashed;
		opacity: 0.6;
	}
	.script {
		margin: 0;
		padding-left: 1.6rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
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
	.chip {
		display: inline-block;
		margin-left: 0.5rem;
		font: 600 0.75rem var(--font);
		padding: 0 0.45rem;
		border-radius: 999px;
		border: 1px solid var(--border);
		vertical-align: top;
	}
	.chip.error,
	.chip.refused {
		border-color: var(--critical);
		background: color-mix(in srgb, var(--critical) 12%, transparent);
	}
	.say {
		margin: 0;
		min-height: 3em;
	}
</style>
