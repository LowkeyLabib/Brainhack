// Boss rounds (PLAN.md §4 "Boss rounds"): unlock rule, question choice and the fight's maths.
import { shuffle, type Rng } from './rng.ts';

export const BOSS_HEARTS = 3;
export const BOSS_QUESTIONS = 10;
export const UNLOCK_SHARE = 0.7;
/** Bonus XP for a win, plus this much per heart left. */
export const BOSS_WIN_XP = 100;
export const BOSS_HEART_XP = 20;

export type TierName = 'none' | 'bronze' | 'silver' | 'gold' | 'mastered';

export interface Unlock {
	/** Playable skills (with questions) in the world. */
	total: number;
	/** How many are at Silver or better. */
	met: number;
	/** How many must be at Silver or better. */
	need: number;
	unlocked: boolean;
}

const SILVER_PLUS: TierName[] = ['silver', 'gold', 'mastered'];

/** `tiers` lists the current tier of each playable skill in the world. */
export function bossUnlock(tiers: TierName[]): Unlock {
	const total = tiers.length;
	const met = tiers.filter((t) => SILVER_PLUS.includes(t)).length;
	const need = Math.ceil(total * UNLOCK_SHARE - 1e-9);
	return { total, met, need, unlocked: total > 0 && met >= need };
}

export interface BossCandidate {
	id: string;
	skill: string;
	difficulty: number;
}

/**
 * Use the authored challenge pool first. Spread questions among skills when possible
 * and use the remaining bank only when the challenge pool cannot fill the fight.
 */
export function pickBoss<T extends BossCandidate>(
	pool: readonly T[], n: number, rng: Rng, difficultyFor: (item: T) => number = item => item.difficulty
): T[] {
	const sorted = shuffle(rng, pool).sort((a, b) => difficultyFor(b) - difficultyFor(a));
	const skills = new Set(pool.map((p) => p.skill)).size || 1;
	const cap = Math.ceil(n / skills);
	const chosen: T[] = [];
	const perSkill = new Map<string, number>();
	for (const group of [sorted.filter(item => item.difficulty >= 4), sorted.filter(item => item.difficulty < 4)]) {
		for (const it of group) {
			if (chosen.length >= n) break;
			const c = perSkill.get(it.skill) ?? 0;
			if (c >= cap) continue;
			perSkill.set(it.skill, c + 1);
			chosen.push(it);
		}
		for (const it of group) {
			if (chosen.length >= n) break;
			if (chosen.includes(it)) continue;
			perSkill.set(it.skill, (perSkill.get(it.skill) ?? 0) + 1);
			chosen.push(it);
		}
	}
	return shuffle(rng, chosen);
}

/**
 * Boss health: the number of correct answers needed to win. With `q` questions and
 * `hearts` lives, the fight is always decided by the last question.
 */
export function bossHp(q: number, hearts = BOSS_HEARTS): number {
	return Math.max(1, q - (hearts - 1));
}

export function bossWinXp(heartsLeft: number): number {
	return BOSS_WIN_XP + BOSS_HEART_XP * heartsLeft;
}
