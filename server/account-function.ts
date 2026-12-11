import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { handleAccount, MAX_ACCOUNT_BODY } from './accounts.ts';
import { gradeFromBank, type BankItem } from './grade-attempt.ts';
import type { GradeAttempt } from './leaderboard.ts';
import { neonAccounts } from './neon.ts';

let grade: GradeAttempt | undefined;

const gradeAnswer: GradeAttempt = (id, revision, answer) => {
	grade ??= gradeFromBank(JSON.parse(readFileSync(join(__dirname, 'bank.json'), 'utf8')) as BankItem[]);
	return grade(id, revision, answer);
};

function fail(res: ServerResponse, status: number, error: string) {
	res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
	res.end(JSON.stringify({ error }));
}

export default async function accountFunction(req: IncomingMessage, res: ServerResponse) {
	const connection = process.env.DATABASE_URL;
	if (!connection) return fail(res, 503, 'Cloud saves are unavailable. This browser is still saving your progress.');
	try {
		const protocol = process.env.VERCEL ? 'https' : 'http';
		const url = new URL(req.url ?? '/api/account', `${protocol}://${req.headers.host ?? 'localhost'}`);
		const method = req.method ?? 'GET';
		const headers = new Headers();
		for (const [name, value] of Object.entries(req.headers)) {
			if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
		}
		const chunks: Buffer[] = [];
		let size = 0;
		if (method === 'POST' || method === 'PUT') {
			for await (const chunk of req) {
				const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
				size += data.length;
				if (size > MAX_ACCOUNT_BODY) return fail(res, 413, 'This save is too large to sync.');
				chunks.push(data);
			}
		}
		const body = method === 'POST' || method === 'PUT' ? Buffer.concat(chunks).toString() : undefined;
		const result = await handleAccount(new Request(url, { method, headers, body }), neonAccounts(connection), gradeAnswer);
		res.writeHead(result.status, Object.fromEntries(result.headers));
		res.end(await result.text());
	} catch (error) {
		console.error('Account request failed', error instanceof Error ? error.name : 'unknown');
		fail(res, 503, 'Cloud saves are temporarily unavailable. This browser is still saving your progress.');
	}
}
