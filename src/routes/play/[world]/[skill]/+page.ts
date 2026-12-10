import { error } from '@sveltejs/kit';
import { allWorlds, findWorld, isQuestion, loadWorld } from '#lib/content/load.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () =>
	allWorlds().flatMap((w) => w.skills.filter((s) => s.itemCount > 0).map((s) => ({ world: w.id, skill: s.id })));

export const load: PageLoad = async ({ params }) => {
	const world = findWorld(params.world);
	const skill = world?.skills.find((s) => s.id === params.skill);
	if (!world || !skill) error(404, 'Skill not found');
	const data = await loadWorld(world.id);
	const pool = data.items.filter(isQuestion).filter((it) => it.skill === skill.id);
	return { world, skill, pool };
};
