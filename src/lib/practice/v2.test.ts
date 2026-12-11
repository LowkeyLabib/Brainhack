import { describe, expect, it } from 'vitest';
import { recordScheduledReview } from '#lib/engine/fsrs.ts';
import { mockDomain, mockModule, nextBand } from '#lib/engine/mock.ts';
import { challengeLink, readChallenge } from '#lib/games/challenge.ts';
import { evidenceExercises, validateEvidenceBank } from './evidence.ts';
import { allReadingQuestions, ieltsGrammarQuestions, ieltsVocabularyQuestions, readingQuestions } from './reading.ts';

describe('v2 practice', () => {
	it('builds unique Reading & Writing and IELTS questions with four distinct choices', () => {
		const sat = readingQuestions('sat');
		const ielts = readingQuestions('ielts');
		expect(sat).toHaveLength(88);
		expect(sat.filter(item => item.difficulty === 5)).toHaveLength(17);
		expect(ielts).toHaveLength(24);
		expect(ieltsGrammarQuestions()).toHaveLength(16);
		expect(ieltsVocabularyQuestions()).toHaveLength(20);
		const all = allReadingQuestions();
		expect(new Set(all.map(item => item.id)).size).toBe(all.length);
		for (const item of all) {
			expect(new Set(item.choices.map(choice => choice.html)).size).toBe(4);
			expect(item.choices.filter(choice => choice.id === item.answer)).toHaveLength(1);
		}
	});

	it('adds eight passage, six table, and six bar-chart questions to the SAT evidence domain', () => {
		const ids = new Set(evidenceExercises.map(item => `sat-reading-evidence-${item.id}`));
		const added = readingQuestions('sat').filter(item => ids.has(item.id));
		expect(added).toHaveLength(20);
		expect(added.filter(item => !item.figure)).toHaveLength(8);
		expect(added.filter(item => item.figure?.kind === 'table')).toHaveLength(6);
		expect(added.filter(item => item.figure?.kind === 'bar')).toHaveLength(6);
		expect(added.every(item => mockDomain(item, 'rw') === 'information')).toBe(true);
		expect(added.map(item => item.answer).sort()).toEqual(['A', 'B', 'C', 'D'].flatMap(label => Array(5).fill(label)));
		expect(() => validateEvidenceBank()).not.toThrow();
	});

	it('rejects a figure when a data edit makes a distractor true', () => {
		const item = evidenceExercises.find(exercise => exercise.id === 'tide-pool-film');
		if (!item?.figure) throw new Error('Expected the tide pool table');
		const figure = { ...item.figure, rows: [['North', 16, 17], ...item.figure.rows.slice(1)] as const };
		expect(() => validateEvidenceBank([{ ...item, figure }])).toThrow('figure contradicts the key for choice 4');
	});

	it('uses all four Reading & Writing domains while keeping consecutive modules distinct', () => {
		const reading = readingQuestions('sat');
		const conventions = Array.from({ length: 20 }, (_, i) => ({
			...reading[i]!, id: `conventions-${i}`, world: 'sat-conventions'
		}));
		const pool = [...reading, ...conventions];
		const first = mockModule(pool, 27, 'standard', 4, new Set(), 'rw');
		const second = mockModule(pool, 27, 'advanced', 5, new Set(first.map(item => item.id)), 'rw');
		for (const module of [first, second]) {
			const counts = new Map<string, number>();
			for (const item of module) {
				const domain = mockDomain(item, 'rw');
				counts.set(domain, (counts.get(domain) ?? 0) + 1);
			}
			expect(Object.fromEntries(counts)).toEqual({ information: 7, craft: 8, expression: 5, 'sat-conventions': 7 });
		}
		expect(new Set([...first, ...second].map(item => item.id)).size).toBe(54);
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
