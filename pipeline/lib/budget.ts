// Hard spending caps, enforced automatically.
// Every run appends its cost to pipeline/reports/ledger.jsonl; the total cap is checked against
// the ledger before a run starts, and the per-run cap (never more than what is left) is
// enforced by the client before every call.
import fs from 'node:fs';
import path from 'node:path';
import { BUDGET_USD, MAX_RUN_USD, REPORT_DIR } from './config.ts';
import type { Llm } from './llm.ts';

const LEDGER = path.join(REPORT_DIR, 'ledger.jsonl');

/** Exit code a run uses when it stops because a cap was reached. */
export const BUDGET_EXIT = 3;

interface Entry {
	at: string;
	label: string;
	usd: number;
	calls: number;
}

function backfill(): void {
	// First use: seed the ledger from run logs written before it existed.
	if (fs.existsSync(LEDGER) || !fs.existsSync(REPORT_DIR)) return;
	const lines: string[] = [];
	for (const f of fs.readdirSync(REPORT_DIR).filter((f) => f.endsWith('.json')).sort()) {
		try {
			const j = JSON.parse(fs.readFileSync(path.join(REPORT_DIR, f), 'utf8')) as {
				usage?: Record<string, { usd?: number; calls?: number; input?: number; output?: number }>;
			};
			let usd = 0;
			let calls = 0;
			for (const u of Object.values(j.usage ?? {})) {
				usd += u.usd ?? 0;
				calls += u.calls ?? 0;
			}
			lines.push(JSON.stringify({ at: f.slice(0, 19), label: f.replace(/\.json$/, ''), usd, calls } satisfies Entry));
		} catch {
			/* skip unreadable logs */
		}
	}
	fs.mkdirSync(REPORT_DIR, { recursive: true });
	fs.writeFileSync(LEDGER, lines.length ? lines.join('\n') + '\n' : '');
}

export function spentSoFar(): number {
	backfill();
	if (!fs.existsSync(LEDGER)) return 0;
	return fs
		.readFileSync(LEDGER, 'utf8')
		.split('\n')
		.filter(Boolean)
		.reduce((n, l) => n + ((JSON.parse(l) as Entry).usd ?? 0), 0);
}

export interface Budget {
	spent: number;
	total: number;
	/** What this run may spend: the per-run cap, or less if the total cap is nearly used up. */
	runCap: number;
	/** Log every call's cost to the ledger as it happens (survives a killed run). */
	attach(llm: Llm, label: string): void;
}

/** Open the budget for a run; exits with BUDGET_EXIT if nothing is left. */
export function openBudget(): Budget {
	const total = BUDGET_USD();
	const spent = spentSoFar();
	const left = total - spent;
	if (left <= 0.01) {
		console.error(`✖ Total spending cap reached: $${spent.toFixed(2)} of $${total.toFixed(2)} (PIPELINE_BUDGET_USD). Stopping.`);
		process.exit(BUDGET_EXIT);
	}
	return {
		spent,
		total,
		runCap: Math.min(MAX_RUN_USD(), left),
		attach(llm, label) {
			fs.mkdirSync(REPORT_DIR, { recursive: true });
			llm.onCost = (usd) => {
				const e: Entry = { at: new Date().toISOString(), label, usd, calls: 1 };
				fs.appendFileSync(LEDGER, JSON.stringify(e) + '\n');
			};
		}
	};
}
