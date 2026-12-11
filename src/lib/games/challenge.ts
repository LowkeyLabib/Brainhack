import type { TimerMode } from '#lib/state/progress.svelte.ts';

export interface Challenge {
	seed: number;
	pace?: TimerMode;
	target?: number;
}

export function readChallenge(search: string): Challenge | undefined {
	const params = new URLSearchParams(search);
	const seed = params.get('seed');
	if (!seed || !/^\d{1,10}$/.test(seed) || Number(seed) > 0xffffffff) return;
	const pace = params.get('pace');
	const target = params.get('target');
	return {
		seed: Number(seed),
		pace: pace === 'normal' || pace === 'relaxed' ? pace : undefined,
		target: target && /^\d{1,7}$/.test(target) ? Number(target) : undefined
	};
}

export function challengeLink(path: string, base: string, seed: number, pace: TimerMode, score: number): string {
	const link = new URL(path, base);
	link.search = new URLSearchParams({ seed: String(seed), pace, target: String(score) }).toString();
	return link.href;
}
