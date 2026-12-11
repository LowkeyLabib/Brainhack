import { error } from '@sveltejs/kit';
import { isPracticeMode, modes } from '#lib/practice/modes.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => Object.keys(modes).map((mode) => ({ mode }));

export const load: PageLoad = ({ params }) => {
	if (!isPracticeMode(params.mode)) error(404, 'Practice not found');
	return { mode: params.mode };
};
