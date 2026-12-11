// Leitner-box spaced review (PLAN.md §4 "Spaced repetition").
// A missed item enters box 1. Boxes 1–5 come back after 1, 3, 7, 14, 30 days.
// Getting a due item right moves it up a box; past box 5 it graduates (box 0, no due date).
// Missing it at any time sends it back to box 1.
import { startOfDayPlus } from './dates.ts';
import type { SavedSchedule } from './fsrs.ts';

export const BOX_DAYS = [1, 3, 7, 14, 30] as const;
export const MAX_BOX = BOX_DAYS.length;

export interface ItemState {
	seen: number;
	wrong: number;
	/** 0 = not in review (never missed, or graduated). 1–5 = Leitner box. */
	box: number;
	/** When the item is next due (ms), or null if not in review. */
	due: number | null;
	last: 'right' | 'wrong';
	/** Content revision last seen; progress resets if the item is materially rewritten. */
	rev: number;
	/** A twin (same skill + technique) has been served since the last miss. */
	twinServed: boolean;
	schedule?: SavedSchedule;
}

export function newItemState(rev: number): ItemState {
	return { seen: 0, wrong: 0, box: 0, due: null, last: 'right', rev, twinServed: false };
}

export function isInReview(s: ItemState | undefined): boolean {
	return !!s && s.box > 0;
}

export function isDue(s: ItemState | undefined, now: number): boolean {
	return !!s && s.box > 0 && s.due !== null && s.due <= now;
}

export function recordReview(prev: ItemState | undefined, rev: number, correct: boolean, now: number): ItemState {
	const s = prev && prev.rev === rev ? prev : newItemState(rev);
	const base = { ...s, seen: s.seen + 1, rev };
	if (!correct) {
		return { ...base, wrong: s.wrong + 1, box: 1, due: startOfDayPlus(now, BOX_DAYS[0]), last: 'wrong', twinServed: false };
	}
	if (s.box === 0) return { ...base, last: 'right' };
	// Right on an item in review: promote only when it was due, so cramming early doesn't skip boxes.
	if (!isDue(s, now)) return { ...base, last: 'right' };
	const next = s.box + 1;
	if (next > MAX_BOX) return { ...base, box: 0, due: null, last: 'right' };
	return { ...base, box: next, due: startOfDayPlus(now, BOX_DAYS[next - 1]!), last: 'right' };
}

/**
 * A due item's twin was served instead of the item itself (PLAN.md §4 "Spaced repetition").
 * The original stays in its box and comes back the next day, so the twin isn't followed
 * straight away by the question it stands in for.
 */
export function serveTwin(s: ItemState, now: number): ItemState {
	return { ...s, twinServed: true, due: s.box > 0 ? startOfDayPlus(now, 1) : s.due };
}
