// XP rules (PLAN.md §4 "Scoring"). Pure functions, no state.

export const XP = {
	SPEED_BONUS: 0.25,
	GOT_IT: 2,
	COMEBACK: 5,
	ROUND_COMPLETE: 20,
	PERFECT_ROUND: 30
} as const;

/** Base XP for a correct answer: 10 + 5 × (difficulty − 1). */
export function baseXp(difficulty: number): number {
	const d = Math.min(5, Math.max(1, Math.round(difficulty)));
	return 10 + 5 * (d - 1);
}

/** Multiplier for a run of `streak` correct answers in a row (including this one). */
export function comboMultiplier(streak: number): number {
	if (streak >= 10) return 3;
	if (streak >= 6) return 2;
	if (streak >= 3) return 1.5;
	return 1;
}

export interface AnswerXpInput {
	correct: boolean;
	difficulty: number;
	/** Correct answers in a row, including this one (0 when wrong). */
	streak: number;
	timeMs: number;
	timeSec: number;
	/** Relaxed mode has no timer, so there is no speed bonus. */
	timed: boolean;
	/** The item was in the review queue (missed before). */
	isReview: boolean;
}

export interface AnswerXp {
	total: number;
	base: number;
	speedBonus: number;
	multiplier: number;
	comeback: number;
	fast: boolean;
}

export function answerXp(i: AnswerXpInput): AnswerXp {
	if (!i.correct) return { total: 0, base: 0, speedBonus: 0, multiplier: 1, comeback: 0, fast: false };
	const base = baseXp(i.difficulty);
	const fast = i.timed && i.timeMs <= i.timeSec * 1000;
	const speedBonus = fast ? Math.round(base * XP.SPEED_BONUS) : 0;
	const multiplier = comboMultiplier(i.streak);
	const comeback = i.isReview ? XP.COMEBACK : 0;
	const total = Math.round((base + speedBonus) * multiplier) + comeback;
	return { total, base, speedBonus, multiplier, comeback, fast };
}

/** Bonus at the end of a round. */
export function roundBonus(correct: number, total: number): number {
	if (total === 0) return 0;
	return XP.ROUND_COMPLETE + (correct === total ? XP.PERFECT_ROUND : 0);
}
