import { describe, expect, it } from 'vitest';
import { daySeed, planDaily } from './daily.ts';
import { relativeDay } from './dates.ts';
import { recordReview, type ItemState } from './review.ts';

const DAY = 86_400_000;
const T0 = new Date(2026, 11, 10, 12).getTime();
const mk = (id: string, skill: string, difficulty: number, technique = id) => ({ id, rev: 1, difficulty, skill, shortcut: { technique } });
const pool = [
	...[1, 2, 3, 4, 5].map((d) => mk(`s${d}`, 'strong', d)),
	...[1, 2, 3, 4, 5].map((d) => mk(`w${d}`, 'weak', d)),
	mk('w-twin', 'weak', 2, 'w2')
];
const ratings: Record<string, number> = { strong: 1150, weak: 850 };
const ratingOf = (it: { skill: string }) => ratings[it.skill]!;

describe('daily brainhack', () => {
	it('is deterministic for a day and changes between days', () => {
		expect(daySeed('2026-12-10')).toBe(daySeed('2026-12-10'));
		expect(daySeed('2026-12-10')).not.toBe(daySeed('2026-12-11'));
		const a = planDaily(pool, ratingOf, {}, '2026-12-10', T0, 6);
		const b = planDaily(pool, ratingOf, {}, '2026-12-10', T0, 6);
		expect(a).toEqual(b);
	});
	it('puts due reviews first (as twins), then fresh items from the weakest skill first', () => {
		const items: Record<string, ItemState> = { w2: recordReview(undefined, 1, false, T0) };
		const plan = planDaily(pool, ratingOf, items, '2026-12-11', T0 + DAY, 4);
		expect(plan.reviews).toBe(1);
		expect(plan.picks[0]).toEqual({ item: pool.at(-1), twinOf: 'w2' });
		expect(plan.picks[1]!.item.skill).toBe('weak');
		expect(plan.picks.map((p) => p.item.id)).not.toContain('w2');
		expect(new Set(plan.picks.map((p) => p.item.id)).size).toBe(4);
	});
	it('picks items near each skill rating', () => {
		const plan = planDaily(pool, ratingOf, {}, '2026-12-10', T0, 2);
		// weak (850) fits difficulty 1 best; strong (1150) fits difficulty 3–4.
		expect(plan.picks[0]!.item.id).toBe('w1');
		expect(plan.picks[1]!.item.difficulty).toBeGreaterThanOrEqual(3);
	});
	it('returns fewer items when the pool is small', () => {
		expect(planDaily(pool.slice(0, 2), ratingOf, {}, '2026-12-10', T0, 10).picks).toHaveLength(2);
	});
	it('omits reported originals and never substitutes reported twins', () => {
		const items = { w2: recordReview(undefined, 1, false, T0) };
		const hiddenTwin = planDaily(pool, ratingOf, items, '2026-12-11', T0 + DAY, 10, ['w-twin']);
		expect(hiddenTwin.picks[0]?.item.id).toBe('w2');
		expect(hiddenTwin.picks.map(({ item }) => item.id)).not.toContain('w-twin');
		const hiddenOriginal = planDaily(pool, ratingOf, items, '2026-12-11', T0 + DAY, 10, ['w2']);
		expect(hiddenOriginal.reviews).toBe(0);
		expect(hiddenOriginal.picks.map(({ item }) => item.id)).not.toContain('w2');
	});
});

describe('relativeDay', () => {
	it('names the day', () => {
		expect(relativeDay(T0, T0)).toBe('today');
		expect(relativeDay(T0 + DAY, T0)).toBe('tomorrow');
		expect(relativeDay(T0 + 3 * DAY, T0)).toBe('in 3 days');
	});
});
