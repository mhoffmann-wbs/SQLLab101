<!-- Back / next / start over for the step-by-step lessons of chapter 15. `step` runs from 0 to `count`. -->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';

	let { step = $bindable(), count }: { step: number; count: number } = $props();

	const text = {
		en: {
			back: 'Back',
			next: 'Next',
			restart: 'Start over',
			step: (i: number, n: number) => `Step ${i} of ${n}`
		},
		de: {
			back: 'Zurück',
			next: 'Weiter',
			restart: 'Von vorn',
			step: (i: number, n: number) => `Schritt ${i} von ${n}`
		}
	};
	const s = $derived(text[currentLang()]);
</script>

<div class="controls">
	<button onclick={() => step--} disabled={step === 0}>← {s.back}</button>
	<button class="primary" onclick={() => step++} disabled={step === count}>{s.next} →</button>
	<button onclick={() => (step = 0)} disabled={step === 0}>{s.restart}</button>
	<span class="count">{s.step(step, count)}</span>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.count {
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	button {
		font: 600 0.85rem var(--font);
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		border-color: var(--accent);
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	button.primary {
		background: var(--accent-fill);
		border-color: var(--accent-fill);
		color: var(--accent-ink);
	}
</style>
