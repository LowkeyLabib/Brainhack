// Daily goal + streak (PLAN.md §4 "Daily habit").
// Meeting the daily XP goal keeps the streak. Every 7th streak day earns a freeze (max 2).
// A freeze covers one missed day automatically.
import { daysBetween } from './dates.ts';

export const MAX_FREEZES = 2;
export const DAILY_GOALS = [50, 100, 200] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];

export interface StreakState {
	count: number;
	/** Last day the goal was met. */
	lastDay: string | null;
	freezes: number;
}

export function newStreak(): StreakState {
	return { count: 0, lastDay: null, freezes: 0 };
}

/**
 * The streak as it stands on `today`, before any goal is met today:
 * consumes freezes for missed days, or resets to 0 if there aren't enough.
 */
export function settleStreak(s: StreakState, today: string): StreakState {
	if (!s.lastDay || s.count === 0) return s;
	const gap = daysBetween(s.lastDay, today);
	if (gap <= 1) return s;
	const missed = gap - 1;
	if (missed <= s.freezes) return { ...s, freezes: s.freezes - missed, lastDay: addDays(s.lastDay, missed) };
	return { count: 0, lastDay: null, freezes: 0 };
}

/** Call when the daily goal is met on `today`. Idempotent per day. */
export function meetGoal(s: StreakState, today: string): StreakState {
	const settled = settleStreak(s, today);
	if (settled.lastDay === today) return settled;
	const count = settled.count + 1;
	const freezes = count % 7 === 0 ? Math.min(MAX_FREEZES, settled.freezes + 1) : settled.freezes;
	return { count, lastDay: today, freezes };
}

function addDays(day: string, n: number): string {
	const [y, m, d] = day.split('-').map(Number) as [number, number, number];
	const dt = new Date(Date.UTC(y, m - 1, d + n));
	return dt.toISOString().slice(0, 10);
}
