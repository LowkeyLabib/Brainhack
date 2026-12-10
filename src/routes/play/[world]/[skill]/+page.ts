import { browser } from '$app/env';
import { error } from '@sveltejs/kit';
import { allWorlds, findWorld, isQuestion, loadWorld } from '#lib/content/load.ts';
import { progress } from '#lib/state/progress.svelte.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () =>
	allWorlds().flatMap((w) => w.skills.filter((s) => s.itemCount > 0).map((s) => ({ world: w.id, skill: s.id })));

export const load: PageLoad = async ({ params }) => {
	const world = findWorld(params.world);
	const skill = world?.skills.find((s) => s.id === params.skill);
	if (!world || !skill) error(404, 'Skill not found');
	const data = await loadWorld(world.id);
	let pool = data.items.filter(isQuestion).filter((it) => it.skill === skill.id);
	// Questions this player reported never come back (progress lives in the browser only).
	if (browser) {
		progress.init();
		pool = pool.filter((it) => !progress.isHidden(it.id));
	}
	return { world, skill, pool };
};
