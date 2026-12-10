import { describe, expect, it } from 'vitest';
import { pickPlacement, placementRatings } from './placement.ts';
import { seededRng } from './select.ts';

const mk = (skill: string, n: number) =>
	Array.from({ length: n }, (_, i) => ({ id: `${skill}-${i}`, difficulty: (i % 5) + 1 }));

describe('placement', () => {
	it('spreads 12 questions evenly across skills, no repeats', () => {
		const pools = ['a', 'b', 'c', 'd'].map((k) => ({ key: k, items: mk(k, 8) }));
		const picks = pickPlacement(pools, 12, seededRng(1));
		expect(picks).toHaveLength(12);
		expect(new Set(picks.map((p) => p.item.id)).size).toBe(12);
		for (const k of ['a', 'b', 'c', 'd']) expect(picks.filter((p) => p.key === k)).toHaveLength(3);
		// medium difficulty leads for each skill
		for (const k of ['a', 'b', 'c', 'd']) expect(picks.find((p) => p.key === k)!.item.difficulty).toBe(3);
	});
	it('fills from bigger skills when small ones run out', () => {
		const picks = pickPlacement([{ key: 'a', items: mk('a', 2) }, { key: 'b', items: mk('b', 20) }, { key: 'c', items: [] }], 12, seededRng(2));
		expect(picks).toHaveLength(12);
		expect(picks.filter((p) => p.key === 'a')).toHaveLength(2);
	});
	it('returns fewer when there are not enough questions', () => {
		expect(pickPlacement([{ key: 'a', items: mk('a', 5) }], 12)).toHaveLength(5);
	});
	it('rates right answers up and misses down, within bounds', () => {
		const r = placementRatings([
			...Array.from({ length: 4 }, () => ({ key: 'up', difficulty: 3, correct: true })),
			...Array.from({ length: 4 }, () => ({ key: 'down', difficulty: 3, correct: false })),
			{ key: 'mid', difficulty: 3, correct: true },
			{ key: 'mid', difficulty: 3, correct: false }
		]);
		expect(r.up).toBeGreaterThan(1080);
		expect(r.up).toBeLessThanOrEqual(1150);
		expect(r.down).toBeLessThan(920);
		expect(r.down).toBeGreaterThanOrEqual(850);
		expect(Math.abs(r.mid! - 1000)).toBeLessThan(10);
	});
});
