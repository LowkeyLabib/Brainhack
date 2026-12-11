import { describe, expect, it } from 'vitest';
import { CURRENT_VERSION, defaultProgress, migrate, parseImport, readSave } from './progress.svelte.ts';

// A realistic v1 save, as written by the M2–M4 app.
const V1 = {
	version: 1,
	createdAt: '2026-11-01T10:00:00.000Z',
	xp: 4210,
	daily: { day: '2026-12-09', xp: 140 },
	dailyGoal: 200,
	streak: { count: 12, lastDay: '2026-12-09', freezes: 1 },
	skills: {
		'SAT/linear-functions': { rating: 1084.2, attempts: 31, correct: 24, lastSeen: 1765000000000 },
		'SAT/subject-verb-agreement': { rating: 962, attempts: 9, correct: 5, lastSeen: 1765000000000 }
	},
	items: {
		'sat-m-alg-lf-0001': { seen: 3, wrong: 1, box: 2, due: 1765300000000, last: 'right', rev: 1, twinServed: true }
	},
	cards: ['backsolve', 'collect-on-bigger-side'],
	lastPlayed: { world: 'sat-algebra', skill: 'linear-functions' },
	settings: { timerMode: 'relaxed', sound: false, theme: 'light' }
};

describe('saved progress v1 → v2', () => {
	it('keeps every v1 field', () => {
		const p = migrate(structuredClone(V1));
		expect(p.version).toBe(CURRENT_VERSION);
		expect(p.xp).toBe(4210);
		expect(p.createdAt).toBe(V1.createdAt);
		expect(p.daily).toEqual(V1.daily);
		expect(p.dailyGoal).toBe(200);
		expect(p.streak).toEqual(V1.streak);
		expect(p.skills).toEqual(V1.skills);
		expect(p.items).toEqual(V1.items);
		expect(p.cards).toEqual(V1.cards);
		expect(p.lastPlayed).toEqual(V1.lastPlayed);
		expect(p.settings).toMatchObject(V1.settings);
	});
	it('adds the v2 fields; existing players count as onboarded', () => {
		const p = migrate(structuredClone(V1));
		expect(p.profile).toEqual({ testDate: null, goalScore: null, onboarded: true, placedAt: null });
		expect(p.hidden).toEqual([]);
		expect(p.settings.reducedMotion).toBe(false);
	});
	it('a fresh save is not onboarded', () => {
		expect(defaultProgress().profile.onboarded).toBe(false);
	});
	it('round-trips unlocked cosmetics and drops out-of-range selections', () => {
		const current = defaultProgress();
		current.settings.theme = 'ember';
		current.settings.avatar = 'trophy';
		current.settings.sound = true;
		current.xp = 2800;
		expect(migrate(JSON.parse(JSON.stringify(current))).settings).toEqual(current.settings);
		expect(migrate({ ...current, xp: 0 }).settings).toMatchObject({ theme: 'dark', avatar: 'bolt', sound: true });
	});
	it('round-trips a v2 save unchanged', () => {
		const p = migrate(structuredClone(V1));
		p.hidden = ['x'];
		p.profile = { testDate: '2027-03-13', goalScore: 1450, onboarded: true, placedAt: '2026-12-10T00:00:00.000Z' };
		p.settings.reducedMotion = true;
		p.brainhackDay = '2026-12-10';
		p.bestStreak = 21;
		expect(migrate(JSON.parse(JSON.stringify(p)))).toEqual(p);
	});
	it('repairs mistyped fields instead of trusting them', () => {
		const p = migrate({
			...structuredClone(V1),
			xp: 'lots',
			cards: ['a', 3, 'a'],
			dailyGoal: 75,
			brainhackDay: 'yesterday',
			bestStreak: -1,
			skills: { ok: { rating: 1000, attempts: 1, correct: 1, lastSeen: 0 }, bad: 'nope' }
		});
		expect(p.xp).toBe(0);
		expect(p.cards).toEqual(['a']);
		expect(p.dailyGoal).toBe(100);
		expect(p.brainhackDay).toBeNull();
		expect(p.bestStreak).toBe(V1.streak.count);
		expect(Object.keys(p.skills)).toEqual(['ok']);
	});
	it('rejects non-saves and future versions', () => {
		expect(readSave(null)).toBeNull();
		expect(readSave([])).toBeNull();
		expect(readSave({ version: CURRENT_VERSION + 1 })).toBeNull();
		expect(migrate('garbage').xp).toBe(0);
	});
	it('clamps goal score and validates test date', () => {
		const p = migrate({ ...structuredClone(V1), version: 2, profile: { testDate: 'soon', goalScore: 1999, onboarded: true } });
		expect(p.profile.testDate).toBeNull();
		expect(p.profile.goalScore).toBe(1600);
	});
});

describe('import', () => {
	it('accepts an export envelope and keeps bh:* extras only', () => {
		const file = JSON.stringify({
			app: 'brainhack',
			exportedAt: '2026-12-10T00:00:00.000Z',
			progress: V1,
			extra: { 'bh:games:v1': '{"speed":12}', other: 'x', 'bh:v1': 'nope' }
		});
		const r = parseImport(file);
		expect(r.ok).toBe(true);
		if (r.ok) {
			expect(r.progress.xp).toBe(4210);
			expect(r.extra).toEqual({ 'bh:games:v1': '{"speed":12}' });
		}
	});
	it('accepts a bare progress object', () => {
		const r = parseImport(JSON.stringify(V1));
		expect(r.ok && r.progress.streak.count).toBe(12);
	});
	it('explains what is wrong with bad files', () => {
		expect(parseImport('{not json')).toMatchObject({ ok: false, error: expect.stringMatching(/JSON/) });
		expect(parseImport('{"hello":1}')).toMatchObject({ ok: false, error: expect.stringMatching(/isn’t a Brainhack/) });
		expect(parseImport(JSON.stringify({ ...V1, version: 99 }))).toMatchObject({ ok: false, error: expect.stringMatching(/newer/) });
	});
});
