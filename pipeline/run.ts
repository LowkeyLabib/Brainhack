// Brainhack question pipeline (local authoring tool, never deployed).
//
//   npm run pipeline -- --skill linear-inequalities --count 10
//   npm run pipeline -- --skill pronoun-agreement --count 2 --dry-run
//   npm run pipeline -- --check-key
//
// Steps per item: generate → deterministic checks → blind solve ×2 → critic,
// with up to MAX_REVISIONS revision rounds on any failure. Fully automatic: passing items
// are published (appended to content/<exam>/<section>/<skill>.yaml as ai-verified); items
// that still fail are rejected and only kept in the JSON log. Boss-level items need a third
// blind solve. Spending is capped per run and in total (pipeline/lib/budget.ts).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { compileContent } from '../scripts/lib/compile.ts';
import { parseNumeric } from '../src/lib/engine/answer.ts';
import { BLUEPRINT_DIR, BOSS_DIFFICULTY, CHUNK_SIZE, CONCURRENCY, DUP_THRESHOLD, MAX_REVISIONS, REPORT_DIR, modelsFor, provider, type Role } from './lib/config.ts';
import { BUDGET_EXIT, openBudget } from './lib/budget.ts';
import { CallError, Llm, describeError } from './lib/llm.ts';
import { checkItem, nearestDuplicate } from './lib/checks.ts';
import { existingItems, loadContent, skillFilePath, techniqueList, type ExistingItem } from './lib/content.ts';
import {
	criticSystem,
	criticUser,
	generatorSystem,
	generatorUser,
	planSlots,
	reviseUser,
	solverPrompt
} from './lib/prompts.ts';
import {
	blueprintSchema,
	criticSchema,
	genBatchSchema,
	genItemSchema,
	solveSchema,
	toSource,
	type Blueprint,
	type GenItem,
	type SourceDraft
} from './lib/schemas.ts';
import { appendItems, appendTechniques, formatId, nextSeq, writeReport, type ItemOutcome } from './lib/write.ts';

const { values: args } = parseArgs({
	options: {
		skill: { type: 'string' },
		exam: { type: 'string', default: 'sat' },
		count: { type: 'string', default: '10' },
		'dry-run': { type: 'boolean', default: false },
		'max-cost': { type: 'string' },
		'check-key': { type: 'boolean', default: false },
		'remaining-items': { type: 'string', default: '580' }
	}
});

function fail(msg: string): never {
	console.error(`✖ ${msg}`);
	process.exit(1);
}

function keyStatus(): string {
	if (provider() === 'anthropic') {
		const key = process.env.ANTHROPIC_API_KEY ?? '';
		if (!key) fail('No key set. Copy .env.example to .env and fill in LLM_* (or ANTHROPIC_API_KEY).');
		return `Provider: anthropic. Key starts with "${key.slice(0, 7)}" (${key.length} chars).`;
	}
	const key = process.env.LLM_API_KEY ?? '';
	if (!key || !process.env.LLM_BASE_URL) fail('LLM_API_KEY and LLM_BASE_URL must be set in .env.');
	return `Provider: OpenAI-compatible at ${process.env.LLM_BASE_URL}. Key starts with "${key.slice(0, 7)}" (${key.length} chars).`;
}

if (args['check-key']) {
	console.log(keyStatus());
	// One tiny structured-output call per configured model proves the key, endpoint, models and JSON output all work.
	const llm = new Llm(0.5);
	try {
		await llm.init();
	} catch (err) {
		fail(describeError(err));
	}
	let ok = true;
	const checks: { role: Role; index: number }[] = [
		{ role: 'generate', index: 0 },
		...modelsFor('solve').map((_, index) => ({ role: 'solve' as Role, index }))
	];
	for (const { role, index } of checks) {
		const model = llm.modelFor(role, index);
		process.stdout.write(`  ${role.padEnd(8)} ${model}… `);
		const before = llm.totalCost();
		const t0 = Date.now();
		try {
			const r = await llm.call(role, solveSchema, {
				system: 'Answer briefly.',
				user: 'What is 17 × 3 − 4? Answer with a single number.',
				effort: 'low',
				modelIndex: index
			});
			const right = r.answer.trim() === '47';
			ok &&= right;
			console.log(`${right ? '✔' : '✖'} answered ${r.answer.trim()} in ${((Date.now() - t0) / 1000).toFixed(1)}s, $${(llm.totalCost() - before).toFixed(5)}`);
		} catch (err) {
			ok = false;
			console.log(`✖ ${describeError(err)}`);
		}
	}
	process.exit(ok ? 0 : 1);
}

if (!args.skill) fail('Pass --skill <skill-id>, e.g. --skill linear-inequalities');
const count = Number(args.count);
if (!Number.isInteger(count) || count < 1 || count > 50) fail('--count must be 1–50');
const maxCostArg = args['max-cost'] ? Number(args['max-cost']) : Infinity;

const bpFile = path.join(BLUEPRINT_DIR, args.exam!, `${args.skill}.yaml`);
if (!fs.existsSync(bpFile)) fail(`No blueprint at ${path.relative(process.cwd(), bpFile)}`);
const bpParsed = blueprintSchema.safeParse(parse(fs.readFileSync(bpFile, 'utf8')));
if (!bpParsed.success) fail(`Blueprint invalid: ${bpParsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
const bp: Blueprint = bpParsed.data;

const tree = loadContent();
const existing = existingItems(tree);
const techniques = techniqueList(tree);
const knownTechniques = new Set(techniques.map((t) => t.id));
const missingTech = bp.techniques.filter((t) => !knownTechniques.has(t));
if (missingTech.length) fail(`Blueprint techniques not in content/techniques: ${missingTech.join(', ')}`);

// Style examples: up to two items from the same section, one per format where possible.
function pickExamples(): ExistingItem[] {
	const same = existing.filter((e) => e.section === bp.section && (e.format === 'mcq' || e.format === 'grid'));
	const picks: ExistingItem[] = [];
	const mcq = same.find((e) => e.format === 'mcq');
	if (mcq) picks.push(mcq);
	const second = bp.formats.grid > 0 ? same.find((e) => e.format === 'grid') : same.find((e) => e.format === 'mcq' && e !== mcq && Number(e.raw.difficulty) >= 3);
	if (second) picks.push(second);
	return picks;
}

const examples = pickExamples();
const inSkill = existing.filter((e) => e.skill === bp.skill);
const slots = planSlots(bp, count);
const chunks: (typeof slots)[] = [];
for (let i = 0; i < slots.length; i += CHUNK_SIZE) chunks.push(slots.slice(i, i + CHUNK_SIZE));
const genSystem = generatorSystem({ bp, techniques, examples });
const critSystem = criticSystem(bp);

if (args['dry-run']) {
	const bar = (t: string) => `\n${'═'.repeat(12)} ${t} ${'═'.repeat(Math.max(0, 60 - t.length))}\n`;
	console.log(bar('GENERATOR SYSTEM (cached)') + genSystem);
	console.log(bar(`GENERATOR USER, chunk 1 of ${chunks.length}`) + generatorUser({ bp, slots: chunks[0]!, avoid: inSkill.map((e) => e.text) }));
	const sample: GenItem = {
		format: 'mcq',
		difficulty: 3,
		timeSec: 60,
		passage: null,
		stem: '(stem of the generated item)',
		choices: (['A', 'B', 'C', 'D'] as const).map((id) => ({ id, text: `(choice ${id})` })),
		workings: '(generator workings)',
		answer: 'B',
		accept: null,
		shortcut: { technique: bp.techniques[0]!, trick: '…', steps: ['…'], trap: '…', trapChoice: 'A' },
		distractors: null,
		explanation: '…',
		verify: null,
		newTechnique: null
	};
	const sp = solverPrompt(sample);
	console.log(bar('BLIND SOLVER SYSTEM') + sp.system + bar('BLIND SOLVER USER (shape)') + sp.user);
	console.log(bar('CRITIC SYSTEM (cached)') + critSystem);
	console.log(bar('CRITIC USER (shape)') + criticUser(sample, [{ answer: 'B', confidence: 0.9 }, { answer: 'B', confidence: 0.8 }], 'B'));
	console.log(bar('PLAN'));
	console.log(`Skill ${bp.skill}: ${count} items in ${chunks.length} generation call(s).`);
	console.log(`Slots: ${slots.map((s) => `${s.format}/d${s.difficulty}`).join(', ')}`);
	console.log(`Existing items in this skill: ${inSkill.length}. Style examples: ${examples.map((e) => e.id).join(', ') || 'none'}.`);
	console.log(`Provider: ${provider()}. Models: ${(['generate', 'revise', 'solve', 'critic'] as Role[]).map((r) => `${r} ${modelsFor(r).join(' + ')}`).join('; ')}`);
	console.log(`Calls per item: 2 solves + 1 critic (+1 revise and repeat on failure). Revisions: up to ${MAX_REVISIONS}. Boss items (d${BOSS_DIFFICULTY}) get a third shuffled solve.`);
	console.log('Dry run: no API calls were made.');
	process.exit(0);
}

console.log(keyStatus());
const startedAt = new Date();
const budget = openBudget();
const claude = new Llm(Math.min(budget.runCap, maxCostArg));
budget.attach(claude, `${startedAt.toISOString().replace(/[:.]/g, '-').slice(0, 19)}-${bp.skill}`);
console.log(`Budget: $${budget.spent.toFixed(2)} of $${budget.total.toFixed(2)} spent so far; this run may spend up to $${Math.min(budget.runCap, maxCostArg).toFixed(2)}.`);
try {
	await claude.init();
} catch (err) {
	fail(describeError(err));
}
console.log(`Models: ${(['generate', 'solve', 'critic'] as Role[]).map((r) => `${r} ${modelsFor(r).join(' + ')}`).join('; ')}`);
const runErrors: string[] = [];
let budgetHit = false;

// 1. Generate
const generated: GenItem[] = [];
for (const [i, chunk] of chunks.entries()) {
	const avoid = [...inSkill.map((e) => e.text), ...generated.map((g) => `${g.passage ?? ''} ${g.stem}`)];
	process.stdout.write(`Generating chunk ${i + 1}/${chunks.length} (${chunk.length} items)… `);
	try {
		const out = await claude.call('generate', genBatchSchema, {
			system: genSystem,
			user: generatorUser({ bp, slots: chunk, avoid }),
			cacheSystem: true
		});
		generated.push(...out.items.slice(0, chunk.length));
		console.log(`got ${out.items.length}. Spent so far $${claude.totalCost().toFixed(2)}`);
	} catch (err) {
		console.log('failed');
		runErrors.push(`generate chunk ${i + 1}: ${describeError(err)}`);
		if (err instanceof CallError && err.message.startsWith('budget')) {
			budgetHit = true;
			break;
		}
	}
}

// 2–5. Check, solve, critique, revise
const TEMP_ID = `${bp.idPrefix}-9999`;

/** The same question with the choices in reverse order and relabeled, for an extra blind solve. */
function shuffled(g: GenItem): { item: GenItem; toOriginal: (letter: string) => string } {
	if (g.format !== 'mcq' || !g.choices) return { item: g, toOriginal: (x) => x };
	const letters = ['A', 'B', 'C', 'D'] as const;
	const rev = [...g.choices].reverse();
	const item: GenItem = { ...g, choices: rev.map((c, i) => ({ id: letters[i]!, text: c.text })) };
	return {
		item,
		toOriginal: (x) => {
			const i = letters.indexOf(x.trim().toUpperCase().replace(/[^ABCD]/g, '').slice(0, 1) as (typeof letters)[number]);
			return i >= 0 ? rev[i]!.id : x;
		}
	};
}


function solverAgrees(g: GenItem, answer: string): boolean {
	if (g.format === 'mcq') return answer.trim().toUpperCase().replace(/[^ABCD]/g, '').slice(0, 1) === g.answer.trim();
	const n = parseNumeric(answer);
	const forms = [g.answer, ...(g.accept ?? [])].map((a) => parseNumeric(a));
	return n !== null && forms.some((f) => f !== null && Math.abs(f - n) <= 1e-6 * Math.max(1, Math.abs(f)));
}

interface Processed {
	index: number;
	gen: GenItem;
	outcome: ItemOutcome['outcome'];
	attempts: number;
	flags: string[];
	notes: string[];
	solves: string[];
}

async function processItem(first: GenItem, index: number): Promise<Processed> {
	let g = first;
	let issues: string[] = [];
	let notes: string[] = [];
	let solves: string[] = [];
	let attempts = 0;
	for (let attempt = 1; attempt <= MAX_REVISIONS + 1; attempt++) {
		attempts = attempt;
		issues = [];
		notes = [];
		solves = [];
		const draft = toSource(g, TEMP_ID, 'ai-verified');
		const extraTech = g.newTechnique && !knownTechniques.has(g.newTechnique.id) ? [g.newTechnique] : [];
		const check = checkItem(draft, g, bp, tree, extraTech);
		issues.push(...check.errors);
		const pool = [
			...existing.map((e) => ({ id: e.id, text: e.text })),
			...generated.slice(0, index).map((x, j) => ({ id: `this run #${j + 1}`, text: `${x.passage ?? ''} ${x.stem}` }))
		];
		const dup = nearestDuplicate(`${g.passage ?? ''} ${g.stem}`, pool);
		if (dup && dup.score >= DUP_THRESHOLD) issues.push(`near-duplicate of ${dup.id} (similarity ${dup.score.toFixed(2)}); use a new setup`);

		if (check.ok) {
			const sp = solverPrompt(g);
			const results = await Promise.all([
				claude.call('solve', solveSchema, { ...sp, modelIndex: 0 }),
				claude.call('solve', solveSchema, { ...sp, modelIndex: 1 })
			]);
			solves = results.map((r) => r.answer.trim());
			results.forEach((r, k) => {
				if (!solverAgrees(g, r.answer)) {
					issues.push(`blind solver ${k + 1} (${claude.modelFor('solve', k)}) answered ${r.answer.trim()} (key ${g.answer}): "${r.reasoning}"`);
				}
			});
			if (g.difficulty >= BOSS_DIFFICULTY) {
				// Boss-level: a third, independent solve with the choices reordered must also agree.
				const sh = shuffled(g);
				const third = await claude.call('solve', solveSchema, { ...solverPrompt(sh.item), modelIndex: 2 });
				const mapped = sh.toOriginal(third.answer);
				solves.push(`${mapped} (shuffled)`);
				if (!solverAgrees(g, mapped)) {
					issues.push(`boss check: third blind solve (${claude.modelFor('solve', 2)}, choices reordered) answered ${mapped} (key ${g.answer}): "${third.reasoning}"`);
				}
			}
			const verdict = await claude.call('critic', criticSchema, {
				system: critSystem,
				user: criticUser(g, results, g.answer),
				cacheSystem: true
			});
			for (const iss of verdict.issues) {
				const line = `critic (${iss.check}): ${iss.detail}`;
				if (iss.severity === 'blocker') issues.push(line);
				else notes.push(line);
			}
			if (!verdict.pass && !verdict.issues.some((x) => x.severity === 'blocker')) issues.push('critic: marked as fail without a blocker');
		}

		if (issues.length === 0) return { index, gen: g, outcome: 'ai-verified', attempts: attempt, flags: [], notes, solves };
		if (attempt <= MAX_REVISIONS) {
			try {
				g = await claude.call('revise', genItemSchema, { system: genSystem, user: reviseUser(g, issues), cacheSystem: true });
			} catch (err) {
				issues.push(`revision failed: ${describeError(err)}`);
				break;
			}
		}
	}
	return {
		index,
		gen: g,
		outcome: 'rejected',
		attempts,
		flags: issues,
		notes,
		solves
	};
}

async function pool<T, R>(items: T[], limit: number, fn: (x: T, i: number) => Promise<R>): Promise<R[]> {
	const out: R[] = new Array(items.length);
	let next = 0;
	await Promise.all(
		Array.from({ length: Math.min(limit, items.length) }, async () => {
			while (next < items.length) {
				const i = next++;
				out[i] = await fn(items[i]!, i);
			}
		})
	);
	return out;
}

// Each item is written the moment it passes, so a stopped run keeps everything published so far.
const skillFile = skillFilePath(bp.exam, bp.section, bp.skill);
let seq = nextSeq(skillFile, bp.idPrefix);
const ids = new Map<number, string>();
function publishNow(p: Processed): void {
	const id = formatId(bp.idPrefix, seq++);
	ids.set(p.index, id);
	const t = p.gen.newTechnique;
	if (t && !knownTechniques.has(t.id)) {
		appendTechniques(bp.exam, [{ ...t }]);
		knownTechniques.add(t.id);
	}
	appendItems(skillFile, bp, [{ item: toSource(p.gen, id, 'ai-verified'), flags: [] }]);
}

console.log(`Checking ${generated.length} items (checks → blind solves → critic, up to ${MAX_REVISIONS} revisions)…`);
const processed = await pool(generated, CONCURRENCY, async (g, i) => {
	try {
		const r = await processItem(g, i);
		if (r.outcome === 'ai-verified') publishNow(r);
		console.log(`  #${i + 1} ${g.format}/d${g.difficulty}: ${r.outcome === 'ai-verified' ? 'published' : 'rejected'}${r.attempts > 1 ? ` (attempt ${r.attempts})` : ''}`);
		return r;
	} catch (err) {
		const msg = describeError(err);
		if (err instanceof CallError && msg.startsWith('budget')) budgetHit = true;
		console.log(`  #${i + 1}: rejected (${msg})`);
		return { index: i, gen: g, outcome: 'rejected' as const, attempts: 1, flags: [`pipeline error: ${msg}`], notes: [], solves: [] };
	}
});

// 6. Report (items were already written as they passed)
const outcomes: ItemOutcome[] = [];
for (const p of processed) {
	const id = ids.get(p.index) ?? `(rejected #${p.index + 1})`;
	outcomes.push({
		id,
		format: p.gen.format,
		difficulty: p.gen.difficulty,
		outcome: p.outcome,
		attempts: p.attempts,
		solves: p.solves,
		key: p.gen.answer,
		flags: [...p.flags, ...p.notes.map((n) => `minor: ${n}`)],
		stem: `${p.gen.passage ? p.gen.passage + ' ' : ''}${p.gen.stem}`
	});
}


// Whole-tree compile, exactly as the site build does.
const after = loadContent();
const full = compileContent({ ...after });
for (const e of full.errors) runErrors.push(`content build: ${e}`);

const stamp = startedAt.toISOString().replace(/[:.]/g, '-').slice(0, 19);
const reportFile = path.join(REPORT_DIR, `${stamp}-${bp.skill}.md`);
writeReport({
	file: reportFile,
	bp,
	requested: count,
	startedAt,
	outcomes,
	usage: claude.usage,
	errors: runErrors,
	remainingItems: Number(args['remaining-items']),
	provider: claude.provider
});
fs.writeFileSync(
	reportFile.replace(/\.md$/, '.json'),
	JSON.stringify({ blueprint: bp, usage: claude.usage, outcomes, items: processed.map((p) => p.gen) }, null, 2)
);


const verified = outcomes.filter((o) => o.outcome === 'ai-verified').length;
console.log(
	`\n${full.errors.length ? '✖' : '✔'} generated ${outcomes.length}, published ${verified}, ` +
		`rejected ${outcomes.length - verified}. ` +
		`Cost $${claude.totalCost().toFixed(2)}. Report: ${path.relative(process.cwd(), reportFile)}`
);
if (runErrors.length) {
	for (const e of runErrors) console.error(`  ${e}`);
	process.exitCode = 1;
}
if (budgetHit) {
	console.error('■ Spending cap reached; stopped.');
	process.exitCode = BUDGET_EXIT;
}
