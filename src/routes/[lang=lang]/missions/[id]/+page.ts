import { error } from '@sveltejs/kit';
import { langs } from '#lib/i18n/langs.ts';
import { getMission, missions } from '#lib/missions/index.ts';
import { getChapter } from '#lib/modules/registry.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () =>
	langs.flatMap((lang) => missions.map((m) => ({ lang, id: m.id })));

export const load: PageLoad = ({ params }) => {
	const mission = getMission(params.id);
	const chapter = mission && getChapter(mission.chapter);
	if (!mission || !chapter) error(404);
	const i = missions.indexOf(mission);
	return { mission, chapter, next: missions[i + 1] };
};
