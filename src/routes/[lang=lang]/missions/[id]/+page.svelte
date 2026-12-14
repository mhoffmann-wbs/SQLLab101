<script lang="ts">
	import PageMeta from '#lib/ui/PageMeta.svelte';
	import { t } from '#lib/i18n/index.ts';
	import { chapterHref, missionsHref } from '#lib/paths.ts';
	import Mission from './Mission.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const lang = $derived(data.lang);
</script>

<PageMeta
	title={`${data.mission.title[lang]} – ${t(lang, 'missions.title')} – SQLLab101`}
	description={data.mission.story[lang].split('\n')[0].replaceAll('`', '')}
	{lang}
/>

<article>
	<p class="eyebrow">
		<a href={missionsHref(lang)}>{t(lang, 'missions.title')}</a>
		·
		<a href={chapterHref(lang, data.chapter.id)}>
			{t(lang, 'chapter.label', { n: data.chapter.number })}: {data.chapter.title[lang]}
		</a>
	</p>
	<h1>{data.mission.title[lang]}</h1>
	{#key data.mission.id}
		<Mission mission={data.mission} next={data.next} {lang} />
	{/key}
</article>

<style>
	article {
		max-width: var(--content-width);
	}
	.eyebrow {
		font-weight: 700;
		font-size: 0.85rem;
		margin: 0;
	}
	.eyebrow a {
		color: var(--accent);
		text-decoration: none;
	}
	h1 {
		margin: 0.25rem 0 1rem;
		font-size: clamp(1.6rem, 3.5vw, 2.2rem);
	}
</style>
