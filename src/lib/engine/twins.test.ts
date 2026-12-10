import { describe, expect, it } from 'vitest';
import { newItemState, recordReview, serveTwin, type ItemState } from './review.ts';
import { countDue, findTwin, pickReview, seededRng } from './select.ts';

const DAY = 86_400_000;
const T0 = new Date(2026, 11, 10, 12).getTime();
const mk = (id: string, technique: string, skill = 'lin') => ({ id, rev: 1, difficulty: 2, skill, shortcut: { technique } });
const pool = [mk('a', 't1'), mk('b', 't1'), mk('c', 't2'), mk('d', 't1', 'other')];
const missed = (): ItemState => recordReview(undefined, 1, false, T0);

describe('twins', () => {
	it('finds a twin with the same skill and technique only', () => {
		const items = { a: missed() };
		expect(findTwin(pool[0]!, pool, items, T0 + DAY, new Set(), seededRng(1))?.id).toBe('b');
		expect(findTwin(pool[2]!, pool, items, T0 + DAY)).toBeUndefined();
	});
	it('serves the twin first, then the original once the twin was served', () => {
		const now = T0 + DAY;
		let items: Record<string, ItemState> = { a: missed() };
		expect(pickReview(pool, items, 10, now)).toEqual([{ item: pool[1], twinOf: 'a' }]);
		items = { a: serveTwin(items.a!, now) };
		// The original waits a day after its twin, then comes back itself.
		expect(pickReview(pool, items, 10, now)).toEqual([]);
		expect(pickReview(pool, items, 10, now + DAY)).toEqual([{ item: pool[0], twinOf: null }]);
	});
	it('serves the original when no twin exists, and nothing before it is due', () => {
		const items = { c: missed() };
		expect(pickReview(pool, items, 10, T0)).toEqual([]);
		expect(pickReview(pool, items, 10, T0 + DAY)).toEqual([{ item: pool[2], twinOf: null }]);
		expect(countDue(pool, items, T0 + DAY)).toBe(1);
	});
	it('never uses a due item, or the same twin twice, as a twin', () => {
		const items = { a: missed(), b: missed() };
		const picks = pickReview(pool, items, 10, T0 + DAY);
		expect(picks.map((p) => p.item.id).sort()).toEqual(['a', 'b']);
		expect(picks.every((p) => p.twinOf === null)).toBe(true);
	});
	it('a new miss clears twinServed', () => {
		const s = recordReview(serveTwin(missed(), T0 + DAY), 1, false, T0 + DAY);
		expect(s.twinServed).toBe(false);
		expect(newItemState(1).twinServed).toBe(false);
	});
});
