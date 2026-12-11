import { describe, expect, it } from 'vitest';
import { bossHp, bossUnlock, bossWinXp, pickBoss, BOSS_HEARTS, type TierName } from './boss.ts';
import { makeRng } from './rng.ts';
import { gameXp, migrateGames } from './store.svelte.ts';

describe('boss unlock', () => {
	it('needs Silver or better on 70% of playable skills', () => {
		expect(bossUnlock([])).toMatchObject({ total: 0, unlocked: false });
		expect(bossUnlock(['silver'])).toMatchObject({ need: 1, met: 1, unlocked: true });
		expect(bossUnlock(['silver', 'bronze', 'gold'])).toMatchObject({ need: 3, met: 2, unlocked: false });
		expect(bossUnlock(['silver', 'mastered', 'gold'])).toMatchObject({ need: 3, unlocked: true });
		// 10 skills → 7 needed, not 8 (no floating-point rounding up).
		const ten = Array.from({ length: 10 }, (_, i): TierName => (i < 7 ? 'gold' : 'none'));
		expect(bossUnlock(ten)).toMatchObject({ need: 7, met: 7, unlocked: true });
		expect(bossUnlock(['none', 'bronze'])).toMatchObject({ need: 2, met: 0, unlocked: false });
	});
});

describe('boss question pick', () => {
	const pool = [
		...Array.from({ length: 8 }, (_, i) => ({ id: `a${i}`, skill: 'a', difficulty: 1 + (i % 4) })),
		...Array.from({ length: 8 }, (_, i) => ({ id: `b${i}`, skill: 'b', difficulty: 1 + (i % 4) })),
		...Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, skill: 'c', difficulty: 1 + (i % 4) }))
	];

	it('takes n distinct items, hardest first, spread across skills', () => {
		const out = pickBoss(pool, 10, makeRng(3));
		expect(out).toHaveLength(10);
		expect(new Set(out.map((o) => o.id)).size).toBe(10);
		for (const s of ['a', 'b', 'c']) expect(out.filter((o) => o.skill === s).length).toBeGreaterThanOrEqual(3);
		// 6 items at difficulty 4 and 6 at 3 exist; the pick must use only those.
		expect(Math.min(...out.map((o) => o.difficulty))).toBeGreaterThanOrEqual(3);
		expect(out.filter((o) => o.difficulty === 4)).toHaveLength(6);
	});

	it('fills from other skills when one skill is short, and copes with tiny pools', () => {
		const lopsided = [...pool.filter((p) => p.skill === 'a'), { id: 'z', skill: 'z', difficulty: 5 }];
		const out = pickBoss(lopsided, 6, makeRng(1));
		expect(out).toHaveLength(6);
		expect(out.some((o) => o.id === 'z')).toBe(true);
		expect(pickBoss(pool.slice(0, 4), 10, makeRng(1))).toHaveLength(4);
	});
});

describe('boss fight maths', () => {
	it('always decides the fight by the last question', () => {
		for (const q of [3, 8, 10]) {
			const hp = bossHp(q);
			// Worst survivable case: hearts−1 misses and hp hits.
			expect(hp + (BOSS_HEARTS - 1)).toBe(q);
		}
		expect(bossHp(1)).toBe(1);
	});
	it('pays a win bonus plus hearts', () => {
		expect(bossWinXp(3)).toBe(160);
		expect(bossWinXp(1)).toBe(120);
	});
});

describe('games store helpers', () => {
	it('turns points into capped XP', () => {
		expect(gameXp(0)).toBe(0);
		expect(gameXp(5)).toBe(2);
		expect(gameXp(250)).toBe(25);
		expect(gameXp(5000)).toBe(60);
	});
	it('migrates bad or partial saves safely', () => {
		expect(migrateGames(null).games.speed.best).toBe(0);
		expect(migrateGames({ version: 2 }).games.match.plays).toBe(0);
		const m = migrateGames({ version: 1, games: { speed: { best: 90 } }, trophies: { w: { wonAt: 'x', bestHearts: 2, wins: 1 } } });
		expect(m.games.speed).toEqual({ best: 90, plays: 0, lastPlayed: null });
		expect(m.trophies.w?.bestHearts).toBe(2);
		expect(m.bossTries).toEqual({});
		expect(m.bossReview).toEqual({});
	});
	it('preserves rematch requirements through backup and reload', () => {
		const backup = { version: 1, bossReview: { required: ['item-1', 2], invalid: 'item-2', fallback: [] } };
		expect(migrateGames(JSON.parse(JSON.stringify(backup))).bossReview).toEqual({ required: ['item-1'], fallback: [] });
	});
});
