import { error } from '@sveltejs/kit';
import { allWorlds, findWorld, isQuestion, loadWorld } from '#lib/content/load.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => allWorlds().map((w) => ({ world: w.id }));

export const load: PageLoad = async ({ params }) => {
	const world = findWorld(params.world);
	if (!world) error(404, 'World not found');
	const playable = new Set(world.skills.filter((s) => s.itemCount > 0).map((s) => s.id));
	const data = await loadWorld(world.id);
	const pool = data.items.filter(isQuestion).filter((it) => playable.has(it.skill));
	return { world, pool };
};
