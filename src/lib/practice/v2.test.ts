import { describe, expect, it } from 'vitest';
import { recordScheduledReview } from '#lib/engine/fsrs.ts';
import { mockModule, nextBand } from '#lib/engine/mock.ts';
import { challengeLink, readChallenge } from '#lib/games/challenge.ts';
import { readingQuestions } from './reading.ts';

describe('v2 practice', () => {
	it('builds unique Reading & Writing and IELTS questions with four distinct choices', () => {
		const sat = readingQuestions('sat');
		const ielts = readingQuestions('ielts');
		expect(sat).toHaveLength(36);
		expect(ielts).toHaveLength(24);
		const all = [...sat, ...ielts];
		expect(new Set(all.map(item => item.id)).size).toBe(all.length);
		for (const item of all) {
			expect(new Set(item.choices.map(choice => choice.html)).size).toBe(4);
			expect(item.choices.filter(choice => choice.id === item.answer)).toHaveLength(1);
		}
	});

	it('selects two distinct adaptive modules from the same bank', () => {
		const pool = [...readingQuestions('sat'), ...readingQuestions('ielts')];
		const first = mockModule(pool, 27, 'standard', 20);
		const second = mockModule(pool, 27, nextBand(22, 27), 21, new Set(first.map(item => item.id)));
		expect(nextBand(12, 27)).toBe('foundation');
		expect(nextBand(22, 27)).toBe('advanced');
		expect(second).toHaveLength(27);
		expect(new Set([...first, ...second].map(item => item.id)).size).toBe(54);
	});

	it('preserves the shared seed, score, and timer settings and rejects out-of-range seeds', () => {
		const share = new URL(challengeLink('/games/speed', 'https://brainhack.test', 0, 'relaxed', 120));
		expect(readChallenge(share.search)).toEqual({ seed: 0, pace: 'relaxed', target: 120 });
		expect(readChallenge('?seed=4294967296')).toBeUndefined();
		expect(readChallenge('?seed=1&pace=unknown&target=-10')).toEqual({ seed: 1 });
	});

	it('marks expanded Match challenge links while keeping the original links compatible', () => {
		const url = new URL(challengeLink('/games/match', 'https://brainhack.test', 10, 'normal', 50, 2));
		expect(readChallenge(url.search)).toEqual({ seed: 10, pace: 'normal', target: 50, bank: 2 });
		expect(readChallenge('?seed=10&pace=normal&target=50')).toEqual({ seed: 10, pace: 'normal', target: 50 });
	});

	it('schedules reviews from new misses while keeping saved items compatible', () => {
		const now = new Date(2026, 10, 1, 12).getTime();
		const miss = recordScheduledReview(undefined, 1, false, now);
		expect(miss.box).toBe(1);
		expect(miss.schedule?.reps).toBe(1);
		expect(recordScheduledReview(miss, 1, true, now + 1000).schedule).toEqual(miss.schedule);
		const review = recordScheduledReview(JSON.parse(JSON.stringify(miss)), 1, true, miss.due!);
		expect(review.schedule?.reps).toBe(2);
		expect(review.due!).toBeGreaterThan(miss.due!);
		expect(recordScheduledReview(miss, 2, true, now).schedule).toBeUndefined();
	});
});
