// Choosing questions for a round (PLAN.md §4): items near the player's skill rating,
// unseen first, aiming for ~70–80% success. Due review items for the skill come first.
import { expectedScore, itemRating } from './rating.ts';
import { isDue, type ItemState } from './review.ts';
import type { DifficultyFor } from './calibration.ts';

export interface Selectable {
	id: string;
	rev: number;
	difficulty: number;
}

export function filterReported<T extends Selectable>(pool: readonly T[], reported: readonly string[]): T[] {
	const hidden = new Set(reported);
	return pool.filter((item) => !hidden.has(item.id));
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
	rng: Rng = Math.random,
	difficultyFor: DifficultyFor = item => item.difficulty
): T[] {
	const due = pool.filter((it) => isDue(items[it.id], now));
	const rest = pool.filter((it) => !isDue(items[it.id], now));

	const scored = shuffle(rest, rng).map((it) => {
		const st = items[it.id];
		const seen = st && st.rev === it.rev ? st.seen : 0;
		const fit = Math.abs(expectedScore(rating, itemRating(difficultyFor(it))) - TARGET_SUCCESS);
		// Unseen items first, then the best difficulty fit. Seen items are heavily penalised.
		return { it, score: seen * 10 + fit };
	});
	scored.sort((a, b) => a.score - b.score);

	const chosen = [...shuffle(due, rng), ...scored.map((s) => s.it)].slice(0, n);
	// Warm up: easier first.
	return chosen.sort((a, b) => difficultyFor(a) - difficultyFor(b));
}

// ── Review rounds with twins (PLAN.md §4 "Spaced repetition") ─────────────────
// When a missed item comes due, the player first gets its twin: a different item from the
// same skill and technique. The original is served the next time it is due.

export interface Twinnable extends Selectable {
	skill: string;
	shortcut?: { technique: string };
}

/** A twin for `original`: same skill + technique, not itself due, not excluded. Unseen first. */
export function findTwin<T extends Twinnable>(
	original: T,
	pool: readonly T[],
	items: Record<string, ItemState | undefined>,
	now: number,
	exclude: ReadonlySet<string> = new Set(),
	rng: Rng = Math.random
): T | undefined {
	const tech = original.shortcut?.technique;
	if (!tech) return undefined;
	const candidates = pool.filter(
		(it) =>
			it.id !== original.id &&
			it.skill === original.skill &&
			it.shortcut?.technique === tech &&
			!exclude.has(it.id) &&
			!isDue(items[it.id], now)
	);
	const seen = (it: T) => {
		const st = items[it.id];
		return st && st.rev === it.rev ? st.seen : 0;
	};
	return shuffle(candidates, rng).sort((a, b) => seen(a) - seen(b))[0];
}

export interface ReviewPick<T> {
	item: T;
	/** Set when `item` is a twin standing in for this due item id. */
	twinOf: string | null;
}

/** Due items across the pool, oldest first, each replaced by its twin when one is owed and exists. */
export function pickReview<T extends Twinnable>(
	pool: readonly T[],
	items: Record<string, ItemState | undefined>,
	n: number,
	now: number,
	rng: Rng = Math.random
): ReviewPick<T>[] {
	const due = dueReviewItems(pool, items, now)
		.sort((a, b) => items[a.id]!.due! - items[b.id]!.due!);
	const used = new Set(due.map((it) => it.id));
	const out: ReviewPick<T>[] = [];
	for (const it of due) {
		if (out.length >= n) break;
		if (!items[it.id]!.twinServed) {
			const twin = findTwin(it, pool, items, now, used, rng);
			if (twin) {
				used.add(twin.id);
				out.push({ item: twin, twinOf: it.id });
				continue;
			}
		}
		out.push({ item: it, twinOf: null });
	}
	return out;
}

/** Count of due items in `pool` (matching content revision). */
export function countDue<T extends Selectable>(pool: readonly T[], items: Record<string, ItemState | undefined>, now: number): number {
	return dueReviewItems(pool, items, now).length;
}

export function dueReviewItems<T extends Selectable>(pool: readonly T[], items: Record<string, ItemState | undefined>, now: number): T[] {
	return pool.filter((it) => items[it.id]?.rev === it.rev && isDue(items[it.id], now));
}
