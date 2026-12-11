// Daily Brainhack (PLAN.md §4 "Daily habit"): one short mixed round per day.
// Due reviews come first (twins included), then fresh questions near the player's rating,
// weakest skills first. The same day and progress always give the same round.
import { expectedScore, itemRating } from './rating.ts';
import type { ItemState } from './review.ts';
import { filterReported, pickReview, seededRng, shuffle, type ReviewPick, type Twinnable } from './select.ts';

export const DAILY_SIZE = 10;
export const DAILY_BONUS = 50;
const TARGET_SUCCESS = 0.75;

/** FNV-1a hash of the day key, used as the day's seed. */
export function daySeed(day: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < day.length; i++) {
		h ^= day.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

export interface DailyPlan<T> {
	picks: ReviewPick<T>[];
	reviews: number;
	fresh: number;
}

export function planDaily<T extends Twinnable>(
	pool: readonly T[],
	/** The player's rating for an item's skill. */
	ratingOf: (it: T) => number,
	items: Record<string, ItemState | undefined>,
	day: string,
	now: number,
	n = DAILY_SIZE,
	reported: readonly string[] = []
): DailyPlan<T> {
	const rng = seededRng(daySeed(day));
	const available = filterReported(pool, reported);
	const review = pickReview(available, items, n, now, rng);
	const used = new Set(review.map((p) => p.item.id));
	for (const it of available) {
		const state = items[it.id];
		if (state?.rev === it.rev && state.box > 0) used.add(it.id);
	}

	// Fresh items, grouped by skill, each skill's list ordered unseen-first then by fit.
	const bySkill = new Map<string, { rating: number; list: T[] }>();
	for (const it of shuffle(available, rng)) {
		if (used.has(it.id)) continue;
		const g = bySkill.get(it.skill) ?? { rating: ratingOf(it), list: [] };
		g.list.push(it);
		bySkill.set(it.skill, g);
	}
	const score = (it: T, rating: number) => {
		const st = items[it.id];
		const seen = st && st.rev === it.rev ? st.seen : 0;
		return seen * 10 + Math.abs(expectedScore(rating, itemRating(it.difficulty)) - TARGET_SUCCESS);
	};
	const groups = [...bySkill.entries()]
		.sort((a, b) => a[1].rating - b[1].rating || (a[0] < b[0] ? -1 : 1))
		.map(([, g]) => [...g.list].sort((a, b) => score(a, g.rating) - score(b, g.rating)));

	// Round-robin across skills, weakest first, so one skill can't fill the whole round.
	const fresh: T[] = [];
	for (let k = 0; fresh.length < n - review.length && groups.some((g) => g.length > k); k++) {
		for (const g of groups) {
			if (fresh.length >= n - review.length) break;
			if (g[k]) fresh.push(g[k]!);
		}
	}
	return {
		picks: [...review, ...fresh.map((item) => ({ item, twinOf: null }))],
		reviews: review.length,
		fresh: fresh.length
	};
}
