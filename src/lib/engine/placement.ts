// Placement quiz (PLAN.md §5 screen 1): 12 questions spread across every skill that has
// questions, then a quick Elo pass per skill to set starting ratings.
import { expectedScore, itemRating, START_RATING } from './rating.ts';
import { shuffle, type Rng } from './select.ts';

export const PLACEMENT_SIZE = 12;
/** Bigger steps than normal play: a few answers have to move the rating a useful distance. */
const PLACEMENT_K = 90;
const MIN_RATING = 850;
const MAX_RATING = 1150;

export interface PlacementPool<T> {
	/** `${exam}/${skill}`, the progress key. */
	key: string;
	items: readonly T[];
}

/**
 * Pick `n` questions round-robin across skills, medium difficulty first so the
 * first answer per skill is the most informative. Each skill's picks alternate
 * easier/harder around the middle.
 */
export function pickPlacement<T extends { id: string; difficulty: number }>(
	pools: readonly PlacementPool<T>[],
	n = PLACEMENT_SIZE,
	rng: Rng = Math.random
): { key: string; item: T }[] {
	const queues = shuffle(
		pools.filter((p) => p.items.length > 0),
		rng
	).map((p) => ({
		key: p.key,
		queue: shuffle(p.items, rng).sort((a, b) => Math.abs(a.difficulty - 3) - Math.abs(b.difficulty - 3))
	}));
	const out: { key: string; item: T }[] = [];
	while (out.length < n && queues.some((q) => q.queue.length)) {
		for (const q of queues) {
			if (out.length >= n) break;
			const item = q.queue.shift();
			if (item) out.push({ key: q.key, item });
		}
	}
	return out;
}

export interface PlacementAnswer {
	key: string;
	difficulty: number;
	correct: boolean;
}

/** Starting rating per skill key, rounded and kept within 850–1150. */
export function placementRatings(answers: readonly PlacementAnswer[]): Record<string, number> {
	const r: Record<string, number> = {};
	for (const a of answers) {
		const cur = r[a.key] ?? START_RATING;
		const next = cur + PLACEMENT_K * ((a.correct ? 1 : 0) - expectedScore(cur, itemRating(a.difficulty)));
		r[a.key] = Math.min(MAX_RATING, Math.max(MIN_RATING, next));
	}
	for (const k of Object.keys(r)) r[k] = Math.round(r[k]!);
	return r;
}
