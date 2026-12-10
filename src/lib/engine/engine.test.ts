import { describe, expect, it } from 'vitest';
import { isGridCorrect, parseNumeric } from './answer.ts';
import { daysBetween, dayKey } from './dates.ts';
import { levelFromXp, levelProgress, xpToReach } from './levels.ts';
import { expectedScore, itemRating, newSkill, stars, tier, updateSkill } from './rating.ts';
import { isDue, recordReview } from './review.ts';
import { answerXp, baseXp, comboMultiplier, roundBonus } from './scoring.ts';
import { pickRound, seededRng } from './select.ts';
import { meetGoal, newStreak, settleStreak } from './streak.ts';

describe('scoring', () => {
	it('base XP grows 5 per difficulty step', () => {
		expect([1, 2, 3, 4, 5].map(baseXp)).toEqual([10, 15, 20, 25, 30]);
	});
	it('combo thresholds at 3, 6, 10', () => {
		expect([1, 2, 3, 5, 6, 9, 10, 20].map(comboMultiplier)).toEqual([1, 1, 1.5, 1.5, 2, 2, 3, 3]);
	});
	it('applies speed bonus then multiplier, then comeback', () => {
		const xp = answerXp({ correct: true, difficulty: 3, streak: 3, timeMs: 10_000, timeSec: 60, timed: true, isReview: true });
		// (20 + 5) × 1.5 = 37.5 → 38, + 5 comeback
		expect(xp.total).toBe(43);
		expect(xp.fast).toBe(true);
	});
	it('no speed bonus when slow or in relaxed mode', () => {
		expect(answerXp({ correct: true, difficulty: 1, streak: 1, timeMs: 61_000, timeSec: 60, timed: true, isReview: false }).total).toBe(10);
		expect(answerXp({ correct: true, difficulty: 1, streak: 1, timeMs: 1_000, timeSec: 60, timed: false, isReview: false }).total).toBe(10);
	});
	it('wrong answers earn nothing and never go negative', () => {
		expect(answerXp({ correct: false, difficulty: 5, streak: 0, timeMs: 1, timeSec: 60, timed: true, isReview: true }).total).toBe(0);
	});
	it('round bonus: +20, +30 more for perfect', () => {
		expect(roundBonus(7, 8)).toBe(20);
		expect(roundBonus(8, 8)).toBe(50);
		expect(roundBonus(0, 0)).toBe(0);
	});
});

describe('levels', () => {
	it('thresholds follow 50·(L−1)·L', () => {
		expect([1, 2, 3, 4, 10].map(xpToReach)).toEqual([0, 100, 300, 600, 4500]);
	});
	it('levelFromXp is exact at boundaries', () => {
		expect(levelFromXp(0)).toBe(1);
		expect(levelFromXp(99)).toBe(1);
		expect(levelFromXp(100)).toBe(2);
		expect(levelFromXp(299)).toBe(2);
		expect(levelFromXp(300)).toBe(3);
		expect(levelFromXp(4500)).toBe(10);
	});
	it('progress within a level', () => {
		expect(levelProgress(150)).toMatchObject({ level: 2, into: 50, needed: 200, pct: 0.25 });
	});
});

describe('rating', () => {
	it('maps difficulty to 800–1200', () => {
		expect([1, 3, 5].map(itemRating)).toEqual([800, 1000, 1200]);
	});
	it('even match has 50% expectation', () => {
		expect(expectedScore(1000, 1000)).toBeCloseTo(0.5);
	});
	it('right answers raise rating, wrong lower it', () => {
		const s = newSkill();
		expect(updateSkill(s, 3, true, 0).rating).toBe(1016);
		expect(updateSkill(s, 3, false, 0).rating).toBe(984);
	});
	it('tiers need 5 attempts', () => {
		expect(tier({ rating: 1120, attempts: 4, correct: 4, lastSeen: 0 })).toBe('none');
		expect(tier({ rating: 1120, attempts: 5, correct: 5, lastSeen: 0 })).toBe('gold');
		expect(tier({ rating: 1160, attempts: 25, correct: 20, lastSeen: 0 })).toBe('mastered');
		expect(stars('silver')).toBe(2);
	});
});

describe('review boxes', () => {
	const day = (d: number, h = 12) => new Date(2026, 0, d, h).getTime();

	it('a miss goes to box 1, due next day', () => {
		const s = recordReview(undefined, 1, false, day(1));
		expect(s.box).toBe(1);
		expect(isDue(s, day(1, 23))).toBe(false);
		expect(isDue(s, day(2, 0))).toBe(true);
	});
	it('right when due promotes through 1,3,7,14,30 days then graduates', () => {
		let s = recordReview(undefined, 1, false, day(1));
		let t = day(2);
		const gaps = [3, 7, 14, 30];
		for (const g of gaps) {
			s = recordReview(s, 1, true, t);
			t = new Date(2026, 0, new Date(t).getDate() + g, 12).getTime();
			expect(isDue(s, t)).toBe(true);
		}
		s = recordReview(s, 1, true, t);
		expect(s.box).toBe(0);
		expect(s.due).toBeNull();
	});
	it('right before due does not promote', () => {
		const s = recordReview(recordReview(undefined, 1, false, day(1)), 1, true, day(1, 18));
		expect(s.box).toBe(1);
	});
	it('a new revision resets progress', () => {
		const s = recordReview(recordReview(undefined, 1, false, day(1)), 2, true, day(3));
		expect(s.box).toBe(0);
		expect(s.wrong).toBe(0);
	});
});

describe('streak', () => {
	it('consecutive days grow the streak; same day is idempotent', () => {
		let s = meetGoal(newStreak(), '2026-01-01');
		s = meetGoal(s, '2026-01-01');
		s = meetGoal(s, '2026-01-02');
		expect(s.count).toBe(2);
	});
	it('earns a freeze every 7 days, max 2', () => {
		let s = newStreak();
		for (let d = 1; d <= 21; d++) s = meetGoal(s, `2026-01-${String(d).padStart(2, '0')}`);
		expect(s.count).toBe(21);
		expect(s.freezes).toBe(2);
	});
	it('a freeze covers one missed day', () => {
		const s = settleStreak({ count: 7, lastDay: '2026-01-07', freezes: 1 }, '2026-01-09');
		expect(s.count).toBe(7);
		expect(s.freezes).toBe(0);
		expect(meetGoal(s, '2026-01-09').count).toBe(8);
	});
	it('breaks without enough freezes', () => {
		expect(settleStreak({ count: 5, lastDay: '2026-01-01', freezes: 1 }, '2026-01-05').count).toBe(0);
	});
});

describe('dates', () => {
	it('day keys and gaps', () => {
		expect(dayKey(new Date(2026, 11, 10, 23, 59))).toBe('2026-12-10');
		expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
	});
});

describe('grid answers', () => {
	it('parses fractions and decimals', () => {
		expect(parseNumeric('7/2')).toBe(3.5);
		expect(parseNumeric('-.5')).toBe(-0.5);
		expect(parseNumeric('1,200')).toBe(1200);
		expect(parseNumeric('abc')).toBeNull();
		expect(parseNumeric('1/0')).toBeNull();
	});
	it('accepts equivalent numeric forms', () => {
		const a = { value: '7/2', accept: ['7/2', '3.5'] };
		expect(isGridCorrect('3.50', a)).toBe(true);
		expect(isGridCorrect('14/4', a)).toBe(true);
		expect(isGridCorrect('3.4', a)).toBe(false);
		expect(isGridCorrect('', a)).toBe(false);
	});
});

describe('round selection', () => {
	const pool = Array.from({ length: 12 }, (_, i) => ({ id: `q${i}`, rev: 1, difficulty: (i % 5) + 1 }));
	it('returns n items, easiest first, no duplicates', () => {
		const r = pickRound(pool, 1000, {}, 8, 0, seededRng(1));
		expect(r).toHaveLength(8);
		expect(new Set(r.map((x) => x.id)).size).toBe(8);
		for (let i = 1; i < r.length; i++) expect(r[i]!.difficulty).toBeGreaterThanOrEqual(r[i - 1]!.difficulty);
	});
	it('prefers unseen items and includes due reviews', () => {
		const items: Record<string, any> = {};
		for (const q of pool.slice(0, 8)) items[q.id] = { seen: 1, wrong: 0, box: 0, due: null, last: 'right', rev: 1, twinServed: false };
		items['q0'] = { seen: 1, wrong: 1, box: 1, due: 0, last: 'wrong', rev: 1, twinServed: false };
		const r = pickRound(pool, 1000, items, 5, 1, seededRng(2)).map((x) => x.id);
		expect(r).toContain('q0');
		for (const id of ['q8', 'q9', 'q10', 'q11']) expect(r).toContain(id);
	});
});
