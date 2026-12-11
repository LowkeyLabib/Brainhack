import { describe, expect, it } from 'vitest';
import { difficultyLookup, estimateDifficulty } from './calibration.ts';
import { pickRound, seededRng } from './select.ts';

describe('question calibration', () => {
	it('moves only after strong evidence and stays within one difficulty level', () => {
		expect(estimateDifficulty(3, 59, 59)).toBe(3);
		expect(estimateDifficulty(3, 180, 131)).toBe(3);
		expect(estimateDifficulty(3, 180, 180)).toBe(2);
		expect(estimateDifficulty(3, 180, 20)).toBe(4);
		expect(estimateDifficulty(5, 180, 0)).toBe(5);
		expect(estimateDifficulty(1, 180, 180)).toBe(1);
		expect(estimateDifficulty(3, 180, 181)).toBe(3);
	});

	it('updates selection without changing the saved rating or applying stale revisions', () => {
		const matched = { id: 'sat-new', rev: 1, difficulty: 3 };
		const stale = { id: 'sat-old', rev: 2, difficulty: 3 };
		const overrides = difficultyLookup([
			{ id: 'sat-new', revision: 1, difficulty: 2 },
			{ id: 'sat-old', revision: 1, difficulty: 2 },
			{ id: 'jump', revision: 1, difficulty: 1 }
		]);
		expect(overrides(stale)).toBe(3);
		expect(overrides({ ...matched, id: 'cat-sat-new' })).toBe(2);
		expect(overrides({ ...matched, id: 'jump' })).toBe(3);
		expect(pickRound([stale, matched], 1000, {}, 1, 0, seededRng(1), overrides)).toEqual([matched]);
		expect(matched.difficulty).toBe(3);
	});
});
