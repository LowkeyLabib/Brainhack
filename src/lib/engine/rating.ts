// Elo-style skill rating and mastery tiers (PLAN.md §4 "Mastery and adaptive difficulty").

export const START_RATING = 1000;

export interface SkillState {
	rating: number;
	attempts: number;
	correct: number;
	lastSeen: number;
}

export function newSkill(rating = START_RATING): SkillState {
	return { rating, attempts: 0, correct: 0, lastSeen: 0 };
}

/** Difficulty 1–5 → item rating 800–1200. */
export function itemRating(difficulty: number): number {
	return 700 + 100 * Math.min(5, Math.max(1, difficulty));
}

/** Probability the player answers an item of rating `d` correctly. */
export function expectedScore(playerRating: number, d: number): number {
	return 1 / (1 + 10 ** ((d - playerRating) / 400));
}

export function kFactor(attempts: number): number {
	return attempts < 20 ? 32 : 16;
}

export function updateSkill(s: SkillState, difficulty: number, correct: boolean, now: number): SkillState {
	const e = expectedScore(s.rating, itemRating(difficulty));
	const rating = s.rating + kFactor(s.attempts) * ((correct ? 1 : 0) - e);
	return {
		rating: Math.round(rating * 10) / 10,
		attempts: s.attempts + 1,
		correct: s.correct + (correct ? 1 : 0),
		lastSeen: now
	};
}

export type Tier = 'none' | 'bronze' | 'silver' | 'gold' | 'mastered';

export const TIER_LABEL: Record<Tier, string> = {
	none: 'Not started',
	bronze: 'Bronze',
	silver: 'Silver',
	gold: 'Gold',
	mastered: 'Mastered'
};

/** Mastery 0–1 maps rating 800 → 0 and 1200 → 1. */
export function masteryPct(rating: number): number {
	return Math.min(1, Math.max(0, (rating - 800) / 400));
}

/** Tiers need a minimum number of attempts so one lucky answer can't earn Gold. */
export function tier(s: SkillState | undefined): Tier {
	if (!s || s.attempts < 5) return 'none';
	if (s.rating >= 1150 && s.attempts >= 20) return 'mastered';
	if (s.rating >= 1100) return 'gold';
	if (s.rating >= 1000) return 'silver';
	if (s.rating >= 900) return 'bronze';
	return 'none';
}

export function stars(t: Tier): 0 | 1 | 2 | 3 {
	switch (t) {
		case 'bronze':
			return 1;
		case 'silver':
			return 2;
		case 'gold':
		case 'mastered':
			return 3;
		default:
			return 0;
	}
}
