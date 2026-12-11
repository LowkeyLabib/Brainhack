import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import { progress } from '#lib/state/progress.svelte.ts';
import type { LayoutLoad } from './$types';

// Every page is prerendered to static HTML; game state lives in the browser.
export const prerender = true;

// New players (nothing saved yet, or onboarding never finished or skipped) start at /start.
export const load: LayoutLoad = ({ url }) => {
	if (!browser) return;
	progress.init();
	const start = resolve('/start');
	if (progress.needsOnboarding && url.pathname !== start && url.pathname !== resolve('/account')) {
		const next = url.pathname + url.search;
		redirect(307, next === resolve('/') ? start : `${start}?next=${encodeURIComponent(next)}`);
	}
};
