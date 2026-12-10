// Choosing questions for a round (PLAN.md §4): items near the player's skill rating,
// unseen first, aiming for ~70–80% success. Due review items for the skill come first.
import { expectedScore, itemRating } from './rating.ts';
import { isDue, type ItemState } from './review.ts';

export interface Selectable {
	id: string;
	rev: number;
	difficulty: number;
}

export type Rng = () => number;

/** Mulberry32: small seeded PRNG so tests (and shared challenges later) are reproducible. */
export function seededRng(seed: number): Rng {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function shuffle<T>(arr: readonly T[], rng: Rng): T[] {
	const out = [...arr];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j]!, out[i]!];
	}
	return out;
}

const TARGET_SUCCESS = 0.75;

export function pickRound<T extends Selectable>(
	pool: readonly T[],
	rating: number,
	items: Record<string, ItemState | undefined>,
	n: number,
	now: number,
	rng: Rng = Math.random
): T[] {
	const due = pool.filter((it) => isDue(items[it.id], now));
	const rest = pool.filter((it) => !isDue(items[it.id], now));

	const scored = shuffle(rest, rng).map((it) => {
		const st = items[it.id];
		const seen = st && st.rev === it.rev ? st.seen : 0;
		const fit = Math.abs(expectedScore(rating, itemRating(it.difficulty)) - TARGET_SUCCESS);
		// Unseen items first, then the best difficulty fit. Seen items are heavily penalised.
		return { it, score: seen * 10 + fit };
	});
	scored.sort((a, b) => a.score - b.score);

	const chosen = [...shuffle(due, rng), ...scored.map((s) => s.it)].slice(0, n);
	// Warm up: easier first.
	return chosen.sort((a, b) => a.difficulty - b.difficulty);
}
