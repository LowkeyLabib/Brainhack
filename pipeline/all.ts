// Fill every skill up to its target number of published items, fully automatically.
//
//   node --env-file-if-exists=.env pipeline/all.ts [--exam sat] [--target 20] [--rounds 3]
//
// 1. Writes blueprints for any skill that lacks one (pipeline/make-blueprints.ts).
// 2. For each skill: counts published items, runs the pipeline for the shortfall, and
//    repeats (up to --rounds) because rejected items leave a gap.
// 3. Stops by itself when a spending cap is reached. Prints totals only.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { PUBLISHED_STATUSES, taxonomySchema } from '../src/lib/content/schema.ts';
import { BLUEPRINT_DIR, REPORT_DIR, ROOT, TARGET_PER_SKILL } from './lib/config.ts';
import { loadContent, skillFilePath } from './lib/content.ts';
import { BUDGET_EXIT, spentSoFar } from './lib/budget.ts';

const { values: args } = parseArgs({
	options: {
		exam: { type: 'string', default: 'sat' },
		target: { type: 'string' },
		rounds: { type: 'string', default: '3' },
		only: { type: 'string' } // comma-separated skill ids
	}
});
const exam = args.exam!;
const target = Number(args.target ?? TARGET_PER_SKILL);
const rounds = Number(args.rounds);
const only = args.only ? new Set(args.only.split(',').map((s) => s.trim())) : null;

const node = process.execPath;
const nodeArgs = ['--env-file-if-exists=.env'];
const startSpent = spentSoFar();
const startedAt = new Date();

const KILLED = -1;
function run(script: string, extra: string[]): number {
	const r = spawnSync(node, [...nodeArgs, path.join(ROOT, 'pipeline', script), ...extra], { cwd: ROOT, stdio: 'inherit' });
	if (r.status === null) return KILLED; // stopped by a signal: the whole fill should stop too
	return r.status;
}
let failuresInARow = 0;

function published(section: string, skill: string): number {
	const file = skillFilePath(exam, section, skill);
	if (!fs.existsSync(file)) return 0;
	const d = parse(fs.readFileSync(file, 'utf8')) as { items?: { meta?: { status?: string } }[] } | null;
	return (d?.items ?? []).filter((i) => PUBLISHED_STATUSES.includes(i.meta?.status as never)).length;
}

console.log(`▶ Blueprints`);
const bpCode = run('make-blueprints.ts', ['--exam', exam]);
if (bpCode === BUDGET_EXIT) process.exit(BUDGET_EXIT);

const tax = loadContent()
	.taxonomies.map((f) => taxonomySchema.parse(f.data))
	.find((t) => t.exam === exam);
if (!tax) throw new Error(`no taxonomy for ${exam}`);

// Fill in passes so a small budget still covers every skill: first every skill to one
// full round (8), then to 12 (enough for twins), then to the target.
const tiers = [...new Set([8, 12, target].filter((t) => t <= target))].sort((a, b) => a - b);
// Interleave worlds (1st skill of every domain, then 2nd, …) so a budget that runs out
// mid-pass still leaves every world with playable skills.
const byDomain = tax.sections.flatMap((s) => s.domains.map((d) => d.skills.map((k) => ({ section: s.id, skill: k.id }))));
const skills: { section: string; skill: string }[] = [];
for (let i = 0; i < Math.max(...byDomain.map((d) => d.length)); i++) {
	for (const d of byDomain) if (d[i]) skills.push(d[i]!);
}
let stoppedForBudget = false;
outer: for (const tier of tiers) {
	console.log(`\n━━ Pass: every skill to ${tier} published items ━━`);
	for (const { section, skill } of skills) {
		if (only && !only.has(skill)) continue;
		if (!fs.existsSync(path.join(BLUEPRINT_DIR, exam, `${skill}.yaml`))) {
			console.log(`⚠ ${skill}: no blueprint, skipped`);
			continue;
		}
		for (let round = 1; round <= rounds; round++) {
			const need = tier - published(section, skill);
			if (need <= 0) break;
			console.log(`\n▶ ${skill}: ${need} more to reach ${tier} (round ${round}/${rounds})`);
			const code = run('run.ts', ['--skill', skill, '--exam', exam, '--count', String(Math.min(need, 25))]);
			if (code === BUDGET_EXIT) {
				stoppedForBudget = true;
				break outer;
			}
			if (code === KILLED) {
				console.log('■ A skill run was stopped; stopping. Run this command again to resume.');
				process.exit(130);
			}
			failuresInARow = code === 0 ? 0 : failuresInARow + 1;
			if (failuresInARow >= 3) {
				console.log('■ Three skill runs in a row failed; stopping. Check the last report, then run again to resume.');
				process.exit(1);
			}
		}
	}
}

// Totals across this invocation, from the per-run JSON logs it produced.
let generated = 0;
let pub = 0;
let rejected = 0;
for (const f of fs.existsSync(REPORT_DIR) ? fs.readdirSync(REPORT_DIR) : []) {
	if (!f.endsWith('.json')) continue;
	const stamp = f.slice(0, 19).replace(/T(\d\d)-(\d\d)-(\d\d)/, 'T$1:$2:$3');
	if (new Date(stamp + 'Z') < new Date(startedAt.toISOString().slice(0, 19) + 'Z')) continue;
	const j = JSON.parse(fs.readFileSync(path.join(REPORT_DIR, f), 'utf8')) as { outcomes?: { outcome: string }[] };
	for (const o of j.outcomes ?? []) {
		generated++;
		if (o.outcome === 'ai-verified') pub++;
		else rejected++;
	}
}
const cost = spentSoFar() - startSpent;
let totalPublished = 0;
for (const s of tax.sections) for (const d of s.domains) for (const k of d.skills) totalPublished += published(s.id, k.id);
console.log(
	`\n${stoppedForBudget ? '■ Stopped: spending cap reached.' : '✔ Done.'} This run: generated ${generated}, published ${pub}, rejected ${rejected}, cost $${cost.toFixed(2)}. ` +
		`Published items in the bank now: ${totalPublished}. Total spent to date: $${spentSoFar().toFixed(2)}.`
);
