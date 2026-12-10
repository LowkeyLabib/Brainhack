import { error } from '@sveltejs/kit';
import { allWorlds, findWorld } from '#lib/content/load.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => allWorlds().map((w) => ({ world: w.id }));

export const load: PageLoad = ({ params }) => {
	const world = findWorld(params.world);
	if (!world) error(404, 'World not found');
	return { world };
};
