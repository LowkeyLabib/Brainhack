import type { AccountDatabase } from './accounts.ts';
import { estimateDifficulty, MIN_CALIBRATION_ATTEMPTS, type DifficultyOverride } from '#lib/engine/calibration.ts';

const WEEK = "(date_trunc('week', now() AT TIME ZONE 'UTC')::date)";
export type GradeAttempt = (id: string, revision: number, answer: string) => { id: string; correct: boolean; difficulty: number } | undefined;

export async function difficultyOverrides(db: AccountDatabase, grade?: GradeAttempt): Promise<DifficultyOverride[]> {
	if (!grade) return [];
	const rows = await db.query(
		`select item_id, revision, attempts, correct from brainhack.question_calibration
		 where attempts >= $1 order by item_id, revision desc limit 2000`, [MIN_CALIBRATION_ATTEMPTS]
	);
	const overrides: DifficultyOverride[] = [];
	for (const { item_id: id, revision, attempts, correct } of rows) {
		if (typeof id !== 'string' || typeof revision !== 'number') continue;
		const item = grade(id, revision, '');
		if (!item || item.id !== id) continue;
		const difficulty = estimateDifficulty(item.difficulty, Number(attempts), Number(correct));
		if (difficulty !== item.difficulty) overrides.push({ id, revision, difficulty });
	}
	return overrides;
}

function attempt(body: Record<string, unknown>, grade: GradeAttempt | undefined) {
	const { id, answer, revision } = body;
	if (typeof id !== 'string' || typeof answer !== 'string' || answer.length > 64
		|| typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) return;
	const result = grade?.(id, revision, answer);
	return result && { ...result, revision };
}

export async function weeklyLeague(db: AccountDatabase, account: unknown, method: string) {
	if (method === 'POST') {
		await db.query(`insert into brainhack.league_members (week_start, account_id) values (${WEEK}, $1)
			on conflict (week_start, account_id) do nothing`, [account]);
	}
	if (method === 'DELETE') {
		await db.query(`delete from brainhack.league_members where week_start = ${WEEK} and account_id = $1`, [account]);
	}
	const [week] = await db.query(
		`select ${WEEK}::text as week,
		 exists (select 1 from brainhack.league_members where week_start = ${WEEK} and account_id = $1) as joined`, [account]
	);
	const entries = await db.query(
		`select a.username, count(s.item_id)::int as correct
		 from brainhack.league_members m
		 join brainhack.accounts a on a.id = m.account_id
		 left join brainhack.league_solved s on s.week_start = m.week_start and s.account_id = m.account_id
		 where m.week_start = ${WEEK}
		 group by a.username order by correct desc, a.username
		 limit 50`
	);
	return { week: week?.week, joined: Boolean(week?.joined), entries };
}

export async function scoreWeeklyAttempt(db: AccountDatabase, account: unknown, body: Record<string, unknown>, grade?: GradeAttempt) {
	const result = attempt(body, grade);
	if (!result?.correct) return;
	await db.query(
		`insert into brainhack.league_solved (week_start, account_id, item_id)
		 select week_start, account_id, $2 from brainhack.league_members
		 where week_start = ${WEEK} and account_id = $1
		 on conflict (week_start, account_id, item_id) do nothing`, [account, result.id]
	);
}

export async function sampleAnswer(db: AccountDatabase, body: Record<string, unknown>, grade?: GradeAttempt) {
	const { id, revision, correct, sample } = body;
	if (typeof id !== 'string' || typeof revision !== 'number' || !Number.isSafeInteger(revision) || typeof correct !== 'boolean') return;
	const result = grade?.(id, revision, '');
	if (!result || typeof sample !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(sample)) return;
	await db.query(
		`with accepted as (
		   insert into brainhack.sample_receipts (event_id) values ($1)
		   on conflict (event_id) do nothing returning event_id
		 )
		 insert into brainhack.question_counts (item_id, revision, attempts, correct)
		 select $2, $3, 1, $4 from accepted
		 on conflict (item_id, revision) do update set
		   attempts = question_counts.attempts + 1,
		   correct = question_counts.correct + excluded.correct`,
		[sample, result.id, revision, correct ? 1 : 0]
	);
}
