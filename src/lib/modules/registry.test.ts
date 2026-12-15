import { describe, expect, it } from 'vitest';
import { langs } from '#lib/i18n/langs.ts';
import { chapters } from './chapters.ts';
import { loadContent, modules } from './registry.ts';

describe('module registry', () => {
	it('has unique chapter ids numbered 1..n', () => {
		expect(new Set(chapters.map((c) => c.id)).size).toBe(chapters.length);
		expect(chapters.map((c) => c.number)).toEqual(chapters.map((_, i) => i + 1));
	});

	it('finds at least one module', () => {
		expect(modules.length).toBeGreaterThan(0);
	});

	it('has content in every language for every module', async () => {
		for (const m of modules) {
			for (const lang of langs) {
				await expect(loadContent(m, lang)).resolves.toBeTruthy();
			}
		}
	}, 60_000); // compiles every module; slow on CI
});
