// Local-calendar day keys ("2026-12-10"). Streaks and daily goals follow the player's own day.

export function dayKey(t: number | Date = Date.now()): string {
	const d = t instanceof Date ? t : new Date(t);
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

/** Whole calendar days from `a` to `b` (both day keys). */
export function daysBetween(a: string, b: string): number {
	const [ay, am, ad] = a.split('-').map(Number) as [number, number, number];
	const [by, bm, bd] = b.split('-').map(Number) as [number, number, number];
	return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export const DAY_MS = 86_400_000;

/** Start of the local day `days` from the day containing `t`. */
export function startOfDayPlus(t: number, days: number): number {
	const d = new Date(t);
	d.setHours(0, 0, 0, 0);
	d.setDate(d.getDate() + days);
	return d.getTime();
}

/** "today", "tomorrow" or "in N days" for a time relative to `now`, by calendar day. */
export function relativeDay(t: number, now: number): string {
	const d = daysBetween(dayKey(now), dayKey(t));
	if (d <= 0) return 'today';
	if (d === 1) return 'tomorrow';
	return `in ${d} days`;
}
