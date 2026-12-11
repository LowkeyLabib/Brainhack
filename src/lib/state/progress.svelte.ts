// Player progress, saved in localStorage under one versioned key (PLAN.md §3 "Saved progress").
// Every read/write is wrapped: storage can be missing (private mode, blocked site data)
// and the app must still work, just without remembering anything.
import { browser } from '$app/env';
import { announceProgressSave } from './progress-events.ts';
import type { QuestionItem } from '#lib/content/types.ts';
import { dayKey } from '#lib/engine/dates.ts';
import { availableAvatar, availableTheme, type Avatar, type Theme } from '#lib/engine/cosmetics.ts';
import { levelFromXp } from '#lib/engine/levels.ts';
import { newSkill, updateSkill, type SkillState } from '#lib/engine/rating.ts';
import { isInReview, serveTwin, type ItemState } from '#lib/engine/review.ts';
import { recordScheduledReview } from '#lib/engine/fsrs.ts';
import { DAILY_GOALS, meetGoal, newStreak, settleStreak, type DailyGoal, type StreakState } from '#lib/engine/streak.ts';

// The key keeps its original name; the format version lives inside the saved object.
export const STORAGE_KEY = 'bh:v1';
export const CURRENT_VERSION = 2;

export type TimerMode = 'normal' | 'relaxed';
export type { Theme } from '#lib/engine/cosmetics.ts';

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
	settings: Settings;
	/** v2: set during onboarding, editable in Settings. */
	profile: Profile;
	/** v2: item ids the player reported; never served to them again. */
	hidden: string[];
	/** Day key the Daily Brainhack was last completed. */
	brainhackDay: string | null;
	bestStreak: number;
}

export interface Settings {
	timerMode: TimerMode;
	sound: boolean;
	theme: Theme;
	avatar: Avatar;
	/** v2: force reduced motion even if the device doesn't ask for it. */
	reducedMotion: boolean;
}

export interface Profile {
	/** Test day as YYYY-MM-DD, or null if not booked. */
	testDate: string | null;
	/** Target total SAT score, 400–1600, or null. */
	goalScore: number | null;
	/** Finished or skipped onboarding. */
	onboarded: boolean;
	/** When the placement quiz set starting ratings (ISO), or null. */
	placedAt: string | null;
}

export const GOAL_SCORE_MIN = 400;
export const GOAL_SCORE_MAX = 1600;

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
		settings: { timerMode: 'normal', sound: false, theme: 'dark', avatar: 'bolt', reducedMotion: false },
		profile: { testDate: null, goalScore: null, onboarded: false, placedAt: null },
		hidden: [],
		brainhackDay: null,
		bestStreak: 0
	};
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strList = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function cleanTestDate(v: unknown): string | null {
	return typeof v === 'string' && DATE_RE.test(v) && !Number.isNaN(Date.parse(v)) ? v : null;
}

export function cleanGoalScore(v: unknown): number | null {
	if (typeof v !== 'number' || !Number.isFinite(v)) return null;
	return Math.min(GOAL_SCORE_MAX, Math.max(GOAL_SCORE_MIN, Math.round(v / 10) * 10));
}

/**
 * Upgrade steps, one per version. Each takes a save at version N and returns version N + 1.
 * v1 → v2: adds profile, hidden items and the reduced-motion setting. Players with a v1 save
 * have already been playing, so they count as onboarded.
 */
const STEPS: Record<number, (p: Record<string, unknown>) => Record<string, unknown>> = {
	1: (p) => ({
		...p,
		version: 2,
		profile: { testDate: null, goalScore: null, onboarded: true, placedAt: null },
		hidden: [],
		settings: { ...(isObj(p.settings) ? p.settings : {}), reducedMotion: false }
	})
};

/**
 * Turn anything read from storage or an imported file into a valid current save.
 * Older versions are upgraded step by step; missing or mistyped fields fall back to defaults.
 * Returns a fresh save for input that isn't a Brainhack save at all (see `readSave` to tell).
 */
export function migrate(raw: unknown): Progress {
	return readSave(raw) ?? defaultProgress();
}

/** Like `migrate`, but returns null when `raw` isn't a usable save (wrong shape or a newer version). */
export function readSave(raw: unknown): Progress | null {
	if (!isObj(raw)) return null;
	let p: Record<string, unknown> = raw;
	if (typeof p.version !== 'number' || !Number.isInteger(p.version) || p.version < 1 || p.version > CURRENT_VERSION) {
		return null;
	}
	while ((p.version as number) < CURRENT_VERSION) p = STEPS[p.version as number]!(p);
	return clean(p);
}

function validEntries(v: unknown, ok: (e: Record<string, unknown>) => boolean): Record<string, unknown> {
	if (!isObj(v)) return {};
	return Object.fromEntries(Object.entries(v).filter(([, e]) => isObj(e) && ok(e)));
}

function clean(p: Record<string, unknown>): Progress {
	const base = defaultProgress();
	const daily = isObj(p.daily) ? p.daily : {};
	const streak = isObj(p.streak) ? p.streak : {};
	const settings = isObj(p.settings) ? p.settings : {};
	const profile = isObj(p.profile) ? p.profile : {};
	const lp = isObj(p.lastPlayed) ? p.lastPlayed : null;
	const goal = DAILY_GOALS.includes(p.dailyGoal as DailyGoal) ? (p.dailyGoal as DailyGoal) : base.dailyGoal;
	const xp = Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, num(p.xp, 0)));
	const level = levelFromXp(xp);
	return {
		version: CURRENT_VERSION,
		createdAt: typeof p.createdAt === 'string' ? p.createdAt : base.createdAt,
		xp,
		daily: {
			day: typeof daily.day === 'string' ? daily.day : base.daily.day,
			xp: Math.max(0, num(daily.xp, 0))
		},
		dailyGoal: goal,
		streak: {
			count: Math.max(0, num(streak.count, 0)),
			lastDay: typeof streak.lastDay === 'string' ? streak.lastDay : null,
			freezes: Math.max(0, num(streak.freezes, 0))
		},
		skills: validEntries(p.skills, (v) => typeof v.rating === 'number' && Number.isFinite(v.rating)) as Progress['skills'],
		items: validEntries(p.items, (v) => typeof v.box === 'number' && typeof v.rev === 'number') as Progress['items'],
		cards: strList(p.cards),
		lastPlayed:
			lp && typeof lp.world === 'string' && typeof lp.skill === 'string' ? { world: lp.world, skill: lp.skill } : null,
		settings: {
			timerMode: settings.timerMode === 'relaxed' ? 'relaxed' : 'normal',
			sound: settings.sound === true,
			theme: availableTheme(settings.theme, level),
			avatar: availableAvatar(settings.avatar, level),
			reducedMotion: settings.reducedMotion === true
		},
		profile: {
			testDate: cleanTestDate(profile.testDate),
			goalScore: cleanGoalScore(profile.goalScore),
			onboarded: profile.onboarded === true,
			placedAt: typeof profile.placedAt === 'string' ? profile.placedAt : null
		},
		hidden: strList(p.hidden),
		brainhackDay: cleanTestDate(p.brainhackDay),
		bestStreak: Math.max(0, Math.floor(num(p.bestStreak, 0)), Math.floor(num(streak.count, 0)))
	};
}

/** `found` is false when nothing was saved yet (a first visit), or storage can't be read. */
function readStorage(): { data: Progress; found: boolean; ok: boolean } {
	try {
		const s = localStorage.getItem(STORAGE_KEY);
		return s ? { data: migrate(JSON.parse(s)), found: true, ok: true } : { data: defaultProgress(), found: false, ok: true };
	} catch {
		return { data: defaultProgress(), found: false, ok: false };
	}
}

/** Other Brainhack keys (e.g. mini-game scores) carried along in exports. */
const EXTRA_PREFIX = 'bh:';

export interface ExportFile {
	app: 'brainhack';
	exportedAt: string;
	progress: Progress;
	/** Other `bh:*` localStorage entries, stored as their raw strings. */
	extra: Record<string, string>;
}

export type ImportResult = { ok: true; progress: Progress; extra: Record<string, string> } | { ok: false; error: string };

/** Validate an export file (or a bare progress object) through `migrate`'s upgrade steps. */
export function parseImport(text: string): ImportResult {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return { ok: false, error: 'That file isn’t valid JSON.' };
	}
	const envelope = isObj(raw) && raw.app === 'brainhack' && isObj(raw.progress);
	const body = envelope ? (raw as Record<string, unknown>).progress : raw;
	if (isObj(body) && typeof body.version === 'number' && body.version > CURRENT_VERSION) {
		return { ok: false, error: 'That file comes from a newer version of Brainhack. Reload the page and try again.' };
	}
	if (!isObj(body) || !('xp' in body) || !('skills' in body)) {
		return { ok: false, error: 'That file isn’t a Brainhack progress export.' };
	}
	const progress = readSave(body);
	if (!progress) return { ok: false, error: 'That file isn’t a Brainhack progress export.' };
	const extra: Record<string, string> = {};
	const rawExtra = envelope ? (raw as Record<string, unknown>).extra : undefined;
	if (isObj(rawExtra)) {
		for (const [k, v] of Object.entries(rawExtra)) {
			if (k.startsWith(EXTRA_PREFIX) && k !== STORAGE_KEY && typeof v === 'string') extra[k] = v;
		}
	}
	return { ok: true, progress, extra };
}

export interface AnswerRecord {
	isReview: boolean;
	tierChanged: boolean;
}

class ProgressStore {
	data = $state<Progress>(defaultProgress());
	ready = $state(false);
	storageOk = $state(true);
	/** True on a first visit: storage works but nothing was saved yet. */
	isNew = $state(false);

	init() {
		if (!browser || this.ready) return;
		const r = readStorage();
		this.data = r.data;
		this.storageOk = r.ok;
		this.isNew = r.ok && !r.found;
		this.rollDay();
		this.ready = true;
	}

	/** Send to onboarding: a first visit, or a save that never finished or skipped it. */
	get needsOnboarding() {
		return this.ready && this.storageOk && !this.data.profile.onboarded;
	}

	save() {
		if (!browser) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
			this.storageOk = true;
		} catch {
			this.storageOk = false;
		}
		announceProgressSave();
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
		return Math.max(this.data.bestStreak, this.data.streak.count);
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

	isReview(item: QuestionItem): boolean {
		const s = this.data.items[item.id];
		return isInReview(s) && s!.rev === item.rev;
	}

	/** Record one answer: skill rating, review box, last played. XP is added separately. */
	recordAnswer(item: QuestionItem, correct: boolean, now = Date.now()) {
		const key = `${item.exam}/${item.skill}`;
		this.data.skills[key] = updateSkill(this.data.skills[key] ?? newSkill(), item.difficulty, correct, now);
		this.data.items[item.id] = recordScheduledReview(this.data.items[item.id], item.rev, correct, now);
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

	setProfile(patch: Partial<Profile>) {
		this.data.profile = { ...this.data.profile, ...patch };
		this.save();
	}

	/** Finish (or skip) onboarding. */
	completeOnboarding() {
		this.data.profile.onboarded = true;
		this.isNew = false;
		this.save();
	}

	/** Placement results: starting ratings for skills the player hasn't practised yet. */
	applyPlacement(ratings: Record<string, number>, now = Date.now()) {
		for (const [key, rating] of Object.entries(ratings)) {
			const cur = this.data.skills[key];
			if (cur && cur.attempts > 0) continue;
			this.data.skills[key] = newSkill(rating);
		}
		this.data.profile.placedAt = new Date(now).toISOString();
		this.save();
	}

	isHidden(id: string): boolean {
		return this.data.hidden.includes(id);
	}

	/** Report a question: drop it from this player's rotation for good. */
	hideItem(id: string) {
		if (this.isHidden(id)) return;
		this.data.hidden.push(id);
		this.save();
	}

	unhideAll() {
		this.data.hidden = [];
		this.save();
	}

	/** Everything needed to restore this browser's progress elsewhere. */
	exportFile(now = Date.now()): ExportFile {
		const extra: Record<string, string> = {};
		try {
			for (let i = 0; i < localStorage.length; i++) {
				const k = localStorage.key(i);
				if (k && k.startsWith(EXTRA_PREFIX) && k !== STORAGE_KEY) extra[k] = localStorage.getItem(k) ?? '';
			}
		} catch {
			// storage blocked: export the in-memory progress only
		}
		return { app: 'brainhack', exportedAt: new Date(now).toISOString(), progress: $state.snapshot(this.data), extra };
	}

	/** Replace all progress with an imported (already validated) save. */
	replaceWith(p: Progress, extra: Record<string, string> = {}) {
		this.data = p;
		this.isNew = false;
		this.rollDay();
		this.save();
		try {
			for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
		} catch {
			// ignore: extras are best effort
		}
	}

	reset() {
		const settings = this.data.settings;
		this.data = { ...defaultProgress(), settings, profile: { ...defaultProgress().profile, onboarded: true } };
		this.save();
	}
}

export const progress = new ProgressStore();
