// Player progress, saved in localStorage under one versioned key (PLAN.md §3 "Saved progress").
// Every read/write is wrapped: storage can be missing (private mode, blocked site data)
// and the app must still work, just without remembering anything.
import { browser } from '$app/env';
import type { QuestionItem } from '#lib/content/types.ts';
import { dayKey } from '#lib/engine/dates.ts';
import { levelFromXp } from '#lib/engine/levels.ts';
import { newSkill, updateSkill, type SkillState } from '#lib/engine/rating.ts';
import { isDue, isInReview, recordReview, serveTwin, type ItemState } from '#lib/engine/review.ts';
import { meetGoal, newStreak, settleStreak, type DailyGoal, type StreakState } from '#lib/engine/streak.ts';

export const STORAGE_KEY = 'bh:v1';
export const CURRENT_VERSION = 1;

export type TimerMode = 'normal' | 'relaxed';
export type Theme = 'system' | 'light' | 'dark';

export interface Progress {
	version: number;
	createdAt: string;
	xp: number;
	daily: { day: string; xp: number };
	dailyGoal: DailyGoal;
	streak: StreakState;
	/** keyed `${exam}/${skill}` */
	skills: Record<string, SkillState>;
	items: Record<string, ItemState>;
	/** technique ids collected */
	cards: string[];
	lastPlayed: { world: string; skill: string } | null;
	settings: { timerMode: TimerMode; sound: boolean; theme: Theme };
	/** Day key the Daily Brainhack was last completed (optional; older saves lack it). */
	brainhackDay?: string;
	/** Longest streak reached (optional; older saves lack it, so read with a fallback). */
	bestStreak?: number;
}

export function defaultProgress(now = Date.now()): Progress {
	return {
		version: CURRENT_VERSION,
		createdAt: new Date(now).toISOString(),
		xp: 0,
		daily: { day: dayKey(now), xp: 0 },
		dailyGoal: 100,
		streak: newStreak(),
		skills: {},
		items: {},
		cards: [],
		lastPlayed: null,
		settings: { timerMode: 'normal', sound: false, theme: 'dark' }
	};
}

/** Upgrade older saves step by step. Add a case for each new version. */
export function migrate(raw: unknown): Progress {
	const base = defaultProgress();
	if (!raw || typeof raw !== 'object') return base;
	const p = raw as Partial<Progress>;
	if (typeof p.version !== 'number' || p.version > CURRENT_VERSION) return base;
	// v1 is current: fill any missing fields from defaults.
	return {
		...base,
		...p,
		daily: { ...base.daily, ...p.daily },
		streak: { ...base.streak, ...p.streak },
		settings: { ...base.settings, ...p.settings },
		version: CURRENT_VERSION
	};
}

function readStorage(): Progress {
	try {
		const s = localStorage.getItem(STORAGE_KEY);
		return s ? migrate(JSON.parse(s)) : defaultProgress();
	} catch {
		return defaultProgress();
	}
}

export interface AnswerRecord {
	isReview: boolean;
	tierChanged: boolean;
}

class ProgressStore {
	data = $state<Progress>(defaultProgress());
	ready = $state(false);
	storageOk = $state(true);

	init() {
		if (!browser || this.ready) return;
		this.data = readStorage();
		this.rollDay();
		this.ready = true;
	}

	save() {
		if (!browser) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
			this.storageOk = true;
		} catch {
			this.storageOk = false;
		}
	}

	get level() {
		return levelFromXp(this.data.xp);
	}

	/** Streak as it stands today (freezes applied, broken streaks shown as 0). */
	get streak(): StreakState {
		return settleStreak(this.data.streak, dayKey());
	}

	get goalMetToday() {
		return this.data.daily.day === dayKey() && this.data.daily.xp >= this.data.dailyGoal;
	}

	get dailyXp() {
		return this.data.daily.day === dayKey() ? this.data.daily.xp : 0;
	}

	skill(exam: string, skill: string): SkillState | undefined {
		return this.data.skills[`${exam}/${skill}`];
	}

	private rollDay() {
		const today = dayKey();
		if (this.data.daily.day !== today) this.data.daily = { day: today, xp: 0 };
		this.data.streak = settleStreak(this.data.streak, today);
	}

	addXp(n: number) {
		if (n <= 0) return;
		this.rollDay();
		const before = this.data.daily.xp;
		this.data.xp += n;
		this.data.daily.xp += n;
		if (before < this.data.dailyGoal && this.data.daily.xp >= this.data.dailyGoal) {
			this.data.streak = meetGoal(this.data.streak, this.data.daily.day);
			this.data.bestStreak = Math.max(this.bestStreak, this.data.streak.count);
		}
		this.save();
	}

	/** Longest streak so far. Saves from before this field existed fall back to the current streak. */
	get bestStreak(): number {
		const best = this.data.bestStreak;
		return Math.max(typeof best === 'number' && Number.isFinite(best) ? best : 0, this.data.streak.count);
	}

	get brainhackDoneToday(): boolean {
		return this.data.brainhackDay === dayKey();
	}

	/** Mark today's Daily Brainhack done. Returns true the first time today (bonus earned). */
	completeBrainhack(): boolean {
		if (this.brainhackDoneToday) return false;
		this.data.brainhackDay = dayKey();
		this.save();
		return true;
	}

	/** A twin stood in for this due item; the original comes back tomorrow. */
	markTwinServed(itemId: string, now = Date.now()) {
		const s = this.data.items[itemId];
		if (!s) return;
		this.data.items[itemId] = serveTwin(s, now);
		this.save();
	}

	/** Items due now (by saved state only; content revisions are checked where the pool is loaded). */
	dueCount(now = Date.now()): number {
		let n = 0;
		for (const s of Object.values(this.data.items)) if (isDue(s, now)) n++;
		return n;
	}

	isReview(item: QuestionItem): boolean {
		const s = this.data.items[item.id];
		return isInReview(s) && s!.rev === item.rev;
	}

	/** Record one answer: skill rating, review box, last played. XP is added separately. */
	recordAnswer(item: QuestionItem, correct: boolean, now = Date.now()) {
		const key = `${item.exam}/${item.skill}`;
		this.data.skills[key] = updateSkill(this.data.skills[key] ?? newSkill(), item.difficulty, correct, now);
		this.data.items[item.id] = recordReview(this.data.items[item.id], item.rev, correct, now);
		this.data.lastPlayed = { world: item.world, skill: item.skill };
		this.save();
	}

	/** Returns true if this is a newly collected technique card. */
	collectCard(technique: string): boolean {
		if (this.data.cards.includes(technique)) return false;
		this.data.cards.push(technique);
		this.save();
		return true;
	}

	setSetting<K extends keyof Progress['settings']>(key: K, value: Progress['settings'][K]) {
		this.data.settings[key] = value;
		this.save();
	}

	setDailyGoal(goal: DailyGoal) {
		this.data.dailyGoal = goal;
		this.save();
	}

	reset() {
		const settings = this.data.settings;
		this.data = { ...defaultProgress(), settings };
		this.save();
	}
}

export const progress = new ProgressStore();
