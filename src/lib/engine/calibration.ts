export const MIN_CALIBRATION_ATTEMPTS = 60;
const PRIOR_WEIGHT = 60;
const BASE_ACCURACY = [0.9, 0.82, 0.74, 0.64, 0.54] as const;
const MIN_CHANGE = 0.08;

interface RatedQuestion {
	id: string;
	rev: number;
	difficulty: number;
}

export type DifficultyFor = (item: RatedQuestion) => number;
export type DifficultyOverride = { id: string; revision: number; difficulty: number };

export function estimateDifficulty(base: number, attempts: number, correct: number): number {
	const expected = Number.isInteger(base) ? BASE_ACCURACY[base - 1] : undefined;
	if (expected === undefined || !Number.isSafeInteger(attempts) || attempts < MIN_CALIBRATION_ATTEMPTS
		|| !Number.isSafeInteger(correct) || correct < 0 || correct > attempts) return base;

	// Keep estimates near the authored rating unless a sustained difference clears the uncertainty band.
	const total = attempts + PRIOR_WEIGHT;
	const estimate = (correct + expected * PRIOR_WEIGHT) / total;
	const margin = 1.96 * Math.sqrt(estimate * (1 - estimate) / total);
	if (estimate + margin < expected - MIN_CHANGE) return Math.min(5, base + 1);
	if (estimate - margin > expected + MIN_CHANGE) return Math.max(1, base - 1);
	return base;
}

export function difficultyLookup(data: unknown): DifficultyFor {
	const byItem = new Map<string, number>();
	if (Array.isArray(data)) for (const entry of data) {
		if (!entry || typeof entry.id !== 'string' || !Number.isSafeInteger(entry.revision)
			|| entry.revision < 1 || !Number.isInteger(entry.difficulty) || entry.difficulty < 1 || entry.difficulty > 5) continue;
		byItem.set(entry.id + '/' + entry.revision, entry.difficulty);
	}
	return item => {
		const id = item.id.startsWith('cat-sat-') ? item.id.slice(4) : item.id;
		const result = byItem.get(id + '/' + item.rev);
		return result !== undefined && Math.abs(result - item.difficulty) === 1 ? result : item.difficulty;
	};
}
