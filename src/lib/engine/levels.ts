// Player levels (PLAN.md §4 "Levels"): reaching level L takes 50 × (L − 1) × L total XP.
// Level 2 at 100 XP, level 3 at 300, level 4 at 600, level 10 at 4,500.

export function xpToReach(level: number): number {
	return 50 * (level - 1) * level;
}

export function levelFromXp(xp: number): number {
	// Solve 50·(L−1)·L ≤ xp for the largest integer L.
	let level = Math.floor((1 + Math.sqrt(1 + (4 * Math.max(0, xp)) / 50)) / 2);
	while (xpToReach(level + 1) <= xp) level++;
	while (level > 1 && xpToReach(level) > xp) level--;
	return Math.max(1, level);
}

export interface LevelProgress {
	level: number;
	into: number;
	needed: number;
	pct: number;
}

export function levelProgress(xp: number): LevelProgress {
	const level = levelFromXp(xp);
	const floor = xpToReach(level);
	const needed = xpToReach(level + 1) - floor;
	const into = xp - floor;
	return { level, into, needed, pct: needed > 0 ? into / needed : 0 };
}
