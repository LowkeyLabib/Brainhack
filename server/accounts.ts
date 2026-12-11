import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { difficultyOverrides, sampleAnswer, scoreWeeklyAttempt, weeklyLeague, type GradeAttempt } from './leaderboard.ts';

export interface AccountDatabase {
	query(text: string, parameters?: unknown[]): Promise<Record<string, unknown>[]>;
}

const compute = promisify(scrypt);
const PASSWORD_BYTES = 64;
const PASSWORD_MIN = 6;
const SESSION_SECONDS = 30 * 24 * 60 * 60;
export const MAX_ACCOUNT_BODY = 512 * 1024;
const COOKIE = 'brainhack_session';
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

async function hashPassword(password: string, salt: string) {
	return (await compute(password, salt, PASSWORD_BYTES) as Buffer).toString('hex');
}

async function matchesPassword(password: string, hash: unknown) {
	const [salt = '', expected = ''] = typeof hash === 'string' ? hash.split(':') : [];
	const derived = Buffer.from(await hashPassword(password, salt || '0'.repeat(32)), 'hex');
	return /^[a-f0-9]{128}$/.test(expected) && timingSafeEqual(derived, Buffer.from(expected, 'hex'));
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra }
	});
}

function cookie(request: Request, value: string, seconds: number) {
	const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
	return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`;
}

function sessionToken(request: Request) {
	const token = (request.headers.get('cookie') ?? '').split(';').map(part => part.trim())
		.find(part => part.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
	return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : undefined;
}

function snapshot(row: Record<string, unknown>) {
	return { account: row.username, revision: row.revision ?? 0, backup: row.backup ?? null };
}

function object(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

function validBackup(backup: unknown): boolean {
	return object(backup) && backup.app === 'brainhack' && object(backup.progress)
		&& Number.isSafeInteger(backup.progress.version) && Number(backup.progress.version) >= 1
		&& typeof backup.progress.xp === 'number' && Number.isFinite(backup.progress.xp)
		&& object(backup.extra) && Object.entries(backup.extra)
			.every(([key, value]) => key.startsWith('bh:') && key !== 'bh:v1' && typeof value === 'string');
}

async function rateLimit(db: AccountDatabase, key: string, maximum: number, minutes: number) {
	const [row] = await db.query(
		`insert into brainhack.login_limits (key, hits, expires_at)
		 values ($1, 1, now() + make_interval(mins => $2::int))
		 on conflict (key) do update
		 set hits = case when login_limits.expires_at <= now() then 1 else login_limits.hits + 1 end,
		     expires_at = case when login_limits.expires_at <= now() then excluded.expires_at else login_limits.expires_at end
		 returning hits`,
		[digest(key), minutes]
	);
	return Number(row?.hits) <= maximum;
}

async function createSession(request: Request, db: AccountDatabase, account: Record<string, unknown>) {
	const token = randomBytes(32).toString('hex');
	await db.query(
		`insert into brainhack.sessions (token_hash, account_id, expires_at)
		 values ($1, $2, now() + interval '30 days')`,
		[digest(token), account.id]
	);
	await db.query('delete from brainhack.sessions where expires_at <= now()');
	await db.query('delete from brainhack.login_limits where expires_at <= now()');
	const [row] = await db.query(
		'select revision, backup from brainhack.progress where account_id = $1', [account.id]
	);
	return json(snapshot({ ...account, ...row }), 200, { 'Set-Cookie': cookie(request, token, SESSION_SECONDS) });
}

async function authenticate(request: Request, db: AccountDatabase, body: Record<string, unknown>, create: boolean) {
	const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
	const password = body.password;
	if (!/^[a-z0-9_]{3,24}$/.test(username) || typeof password !== 'string' || [...password].length < PASSWORD_MIN) {
		return json({ error: create ? 'Use a username with 3–24 letters, numbers, or underscores, and a password of at least 6 characters.' : 'That username or password is incorrect.' }, 400);
	}

	const address = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
	const allowed = await rateLimit(db, `name:${username}`, 8, 15);
	const allowedAddress = !address || await rateLimit(db, `${create ? 'register' : 'login'}:${address}`, create ? 8 : 40, 15);
	if (!allowed || !allowedAddress) return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);

	if (create) {
		const salt = randomBytes(16).toString('hex');
		const hash = `${salt}:${await hashPassword(password, salt)}`;
		const [account] = await db.query(
			`insert into brainhack.accounts (id, username, password_hash)
			 values ($1, $2, $3) on conflict (username) do nothing returning id, username`,
			[randomUUID(), username, hash]
		);
		if (!account) return json({ error: 'That username is taken.' }, 409);
		return createSession(request, db, account);
	}

	const [account] = await db.query(
		'select id, username, password_hash from brainhack.accounts where username = $1', [username]
	);
	if (!await matchesPassword(password, account?.password_hash) || !account) {
		return json({ error: 'That username or password is incorrect.' }, 401);
	}
	return createSession(request, db, account);
}

export async function handleAccount(request: Request, db: AccountDatabase, grade?: GradeAttempt): Promise<Response> {
	const url = new URL(request.url);
	const operation = url.searchParams.get('op') ?? 'session';
	if (request.method === 'GET' && operation === 'calibration') {
		return json(await difficultyOverrides(db, grade), 200, {
			'Cache-Control': 'public, max-age=300',
			'CDN-Cache-Control': 'public, s-maxage=900'
		});
	}
	if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
		return json({ error: 'Open Brainhack to make this request.' }, 403);
	}
	let body: unknown;
	if (request.method === 'POST' || request.method === 'PUT') {
		const input = await request.text();
		if (Buffer.byteLength(input) > MAX_ACCOUNT_BODY) return json({ error: 'This save is too large to sync.' }, 413);
		if (input) {
			try {
				body = JSON.parse(input);
			} catch {
				return json({ error: 'This request is missing its data.' }, 400);
			}
		}
	}
	if (request.method === 'POST' && (operation === 'register' || operation === 'login') && object(body)) {
		return authenticate(request, db, body, operation === 'register');
	}
	if (request.method === 'POST' && operation === 'sample' && object(body)) {
		const address = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
		if (address && !await rateLimit(db, `sample:${address}`, 300, 5)) return json({ error: 'Too many attempts.' }, 429);
		await sampleAnswer(db, body, grade);
		return json({ saved: true });
	}

	const token = sessionToken(request);
	if (operation === 'session' && request.method === 'DELETE') {
		if (token) await db.query('delete from brainhack.sessions where token_hash = $1', [token]);
		return json({ account: null }, 200, { 'Set-Cookie': cookie(request, '', 0) });
	}
	if (!token) return json({ error: 'Sign in to use cloud saves.' }, 401);
	const [account] = await db.query(
		`select a.id, a.username, p.revision, p.backup
		 from brainhack.sessions s
		 join brainhack.accounts a on a.id = s.account_id
		 left join brainhack.progress p on p.account_id = a.id
		 where s.token_hash = $1 and s.expires_at > now()`, [token]
	);
	if (!account) return json({ error: 'Sign in again to sync.' }, 401);
	if (request.method === 'GET' && operation === 'session') return json(snapshot(account));
	if (operation === 'league' && ['GET', 'POST', 'DELETE'].includes(request.method)) return json(await weeklyLeague(db, account.id, request.method));
	if (operation === 'attempt' && request.method === 'POST' && object(body)) {
		await scoreWeeklyAttempt(db, account.id, body, grade);
		return json({ saved: true });
	}

	if (request.method === 'PUT' && operation === 'progress' && object(body)) {
		const { revision, backup } = body;
		if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0 || !validBackup(backup)) {
			return json({ error: 'This save could not be read.' }, 400);
		}
		const [stored] = revision === 0
			? await db.query(
				`insert into brainhack.progress (account_id, revision, backup)
				 values ($1, 1, $2::jsonb) on conflict (account_id) do nothing returning revision`,
				[account.id, JSON.stringify(backup)]
			)
			: await db.query(
				`update brainhack.progress set revision = revision + 1, backup = $3::jsonb
				 where account_id = $1 and revision = $2 returning revision`,
				[account.id, revision, JSON.stringify(backup)]
			);
		return stored ? json({ revision: stored.revision }) : json({ error: 'A newer save is available.' }, 409);
	}
	return json({ error: 'That account action is unavailable.' }, 405);
}
