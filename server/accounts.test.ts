import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { handleAccount, type AccountDatabase } from './accounts.ts';
import { gradeFromBank } from './grade-attempt.ts';

const pg = new PGlite();
const db: AccountDatabase = {
	async query(text, parameters) {
		return (await pg.query(text, parameters)).rows as Record<string, unknown>[];
	}
};
const origin = 'https://brainhack.test';
const grade = gradeFromBank([{ id: 'sat-test-question', rev: 1, format: 'mcq', answer: 'B', difficulty: 3 }]);
const call = (op: string, method = 'GET', body?: unknown, cookie?: string, source = origin) =>
	handleAccount(new Request(origin + '/api/account?op=' + op, {
		method,
		headers: { origin: source, ...(cookie ? { cookie } : {}) },
		body: body === undefined ? undefined : JSON.stringify(body)
	}), db, grade);
const backup = (xp: number) => ({ app: 'brainhack', progress: { version: 2, xp }, extra: { 'bh:games:v1': '{}' } });
const cookieFrom = (result: Response) => result.headers.get('set-cookie')!.split(';')[0]!;
const account = (username: string, password = '!1 x?.') => call('register', 'POST', { username, password });

beforeAll(() => pg.exec(readFileSync(new URL('./accounts.sql', import.meta.url), 'utf8')).then(() => undefined), 30_000);
afterAll(() => pg.close());

describe('Brainhack accounts', () => {
	it('creates and signs into an account with a six-character password containing a space', async () => {
		const register = await account('Arcade_1');
		expect(register.status).toBe(200);
		expect(await register.json()).toEqual({ account: 'arcade_1', backup: null, revision: 0 });
		expect(register.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Lax; Max-Age=2592000; Secure/);
		expect((await account('aRCaDe_1')).status).toBe(409);
		expect((await call('login', 'POST', { username: 'ARCADE_1', password: '!1 x?.' })).status).toBe(200);
		expect((await call('login', 'POST', { username: 'arcade_1', password: '!1xx?.' })).status).toBe(401);
		expect((await account('too_short', 'short')).status).toBe(400);
	});

	it('uses authenticated ownership and rejects a stale upload', async () => {
		const first = cookieFrom(await account('puzzle_1'));
		const second = cookieFrom(await account('puzzle_2'));
		const saved = await call('progress', 'PUT', { revision: 0, backup: backup(25) }, first);
		expect(await saved.json()).toEqual({ revision: 1 });
		expect((await call('progress', 'PUT', { revision: 0, backup: backup(0) }, first)).status).toBe(409);
		expect((await call('progress', 'PUT', { revision: 1, backup: backup(999) }, second)).status).toBe(409);
		expect(await (await call('session', 'GET', undefined, second)).json())
			.toEqual({ account: 'puzzle_2', revision: 0, backup: null });
		expect(await (await call('session', 'GET', undefined, first)).json())
			.toEqual({ account: 'puzzle_1', revision: 1, backup: backup(25) });
	});

	it('rejects cross-origin writes and revokes a signed-out session', async () => {
		const cookie = cookieFrom(await account('guarded_1'));
		expect((await call('progress', 'PUT', { revision: 0, backup: backup(2) }, cookie, 'https://elsewhere.test')).status).toBe(403);
		expect((await call('session', 'DELETE', undefined, cookie)).headers.get('set-cookie')).toContain('Max-Age=0');
		expect((await call('session', 'GET', undefined, cookie)).status).toBe(401);
	});

	it('limits repeated password guesses in PostgreSQL', async () => {
		const { status } = await account('limited_1');
		expect(status).toBe(200);
		for (let attempt = 0; attempt < 7; attempt++) {
			expect((await call('login', 'POST', { username: 'limited_1', password: 'wrong?' })).status).toBe(401);
		}
		expect((await call('login', 'POST', { username: 'limited_1', password: '!1 x?.' })).status).toBe(429);
	}, 15000);
});

describe('v2 league and calibration', () => {
	it('scores distinct correct answers for opted-in members only', async () => {
		const cookie = cookieFrom(await account('league_tester'));
		const wrong = { id: 'sat-test-question', revision: 1, answer: 'A' };
		const right = { ...wrong, answer: 'B' };
		await call('attempt', 'POST', right, cookie);
		await call('league', 'POST', undefined, cookie);
		await call('attempt', 'POST', wrong, cookie);
		await call('attempt', 'POST', { ...right, revision: 2 }, cookie);
		const row = async () => (await (await call('league', 'GET', undefined, cookie)).json()).entries[0];
		expect(await row()).toEqual({ username: 'league_tester', correct: 0 });
		await call('attempt', 'POST', right, cookie);
		await call('attempt', 'POST', { ...right, id: 'cat-' + right.id }, cookie);
		expect(await row()).toEqual({ username: 'league_tester', correct: 1 });
		await call('league', 'DELETE', undefined, cookie);
		expect(await row()).toBeUndefined();
	});

	it('counts each anonymous sample once and keeps counts by question revision', async () => {
		const sample = { id: 'sat-test-question', revision: 1, sample: '00000000-0000-4000-8000-000000000001' };
		await call('sample', 'POST', { ...sample, correct: true });
		await call('sample', 'POST', { ...sample, correct: false });
		await call('sample', 'POST', { ...sample, correct: false, sample: '00000000-0000-4000-8000-000000000002' });
		expect(await db.query('select * from brainhack.question_counts')).toEqual([
			{ item_id: 'sat-test-question', revision: 1, attempts: 2, correct: 1 }
		]);
	});

	it('publishes only an anonymous one-level override for the current revision', async () => {
		const early = await call('calibration');
		expect(early.headers.get('cache-control')).toBe('public, max-age=300');
		expect(early.headers.has('set-cookie')).toBe(false);
		expect(await early.json()).toEqual([]);
		await pg.exec(`
			update brainhack.question_counts set attempts=180, correct=180 where item_id='sat-test-question' and revision=1;
			insert into brainhack.question_counts (item_id, revision, attempts, correct)
				values ('sat-test-question', 2, 180, 0), ('retired-question', 1, 180, 0);
		`);
		const calibrated = await call('calibration');
		expect(await calibrated.json()).toEqual([{ id: 'sat-test-question', revision: 1, difficulty: 2 }]);
	});
});
