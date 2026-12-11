import type { TimerMode } from '#lib/state/progress.svelte.ts';

export interface Challenge {
	seed: number;
	pace?: TimerMode;
	target?: number;
	bank?: 2;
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
		target: target && /^\d{1,7}$/.test(target) ? Number(target) : undefined,
		...(params.get('bank') === '2' ? { bank: 2 as const } : {})
	};
}

export function challengeLink(path: string, base: string, seed: number, pace: TimerMode, score: number, bank?: 2): string {
	const link = new URL(path, base);
	link.search = new URLSearchParams({ seed: String(seed), pace, target: String(score) }).toString();
	if (bank) link.searchParams.set('bank', String(bank));
	return link.href;
}
