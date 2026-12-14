import { resolve } from '$app/paths';
import type { Lang } from '#lib/i18n/langs.ts';

// All internal links go through these helpers so the GitHub Pages base path and
// the trailing slash (trailingSlash = 'always') are applied consistently.

export function homeHref(lang: Lang): string {
	return resolve('/[lang=lang]', { lang }) + '/';
}

export function chapterHref(lang: Lang, chapter: string): string {
	return resolve('/[lang=lang]/[chapter]', { lang, chapter }) + '/';
}

export function moduleHref(lang: Lang, chapter: string, module: string): string {
	return resolve('/[lang=lang]/[chapter]/[module]', { lang, chapter, module }) + '/';
}

export function missionsHref(lang: Lang): string {
	return resolve('/[lang=lang]/missions', { lang }) + '/';
}

export function missionHref(lang: Lang, id: string): string {
	return resolve('/[lang=lang]/missions/[id]', { lang, id }) + '/';
}

export function sandboxHref(lang: Lang): string {
	return resolve('/[lang=lang]/sandbox', { lang }) + '/';
}

/**
 * The same page in another language, built from the route id and params. (Slicing the pathname
 * doesn't work: during prerendering resolve() yields relative paths like `../../`.)
 */
export function switchLangHref(
	route: string | null,
	params: { chapter?: string; module?: string; id?: string },
	lang: Lang
): string {
	if (route === '/[lang=lang]/missions/[id]' && params.id) return missionHref(lang, params.id);
	if (route === '/[lang=lang]/missions') return missionsHref(lang);
	if (route === '/[lang=lang]/sandbox') return sandboxHref(lang);
	if (params.chapter && params.module) return moduleHref(lang, params.chapter, params.module);
	if (params.chapter) return chapterHref(lang, params.chapter);
	return homeHref(lang);
}
