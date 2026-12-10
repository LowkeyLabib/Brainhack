// Prompt builders for each role. Kept free of API code so --dry-run can print them.
import { stringify } from 'yaml';
import type { ExistingItem, TechniqueRef } from './content.ts';
import type { Blueprint, GenItem } from './schemas.ts';

export interface Slot {
	format: 'mcq' | 'grid';
	difficulty: number;
}

/** Expand the blueprint's format and difficulty mix into `count` concrete slots. */
export function planSlots(bp: Blueprint, count: number): Slot[] {
	const diffs: number[] = [];
	for (const d of ['1', '2', '3', '4', '5'] as const) for (let i = 0; i < (bp.difficulty[d] ?? 0); i++) diffs.push(Number(d));
	const totalFmt = bp.formats.mcq + bp.formats.grid;
	const slots: Slot[] = [];
	for (let i = 0; i < count; i++) {
		// Spread difficulties and formats evenly across any count.
		const difficulty = diffs.length ? diffs[Math.floor((i * diffs.length) / count)]! : 3;
		const gridShare = totalFmt ? bp.formats.grid / totalFmt : 0;
		const gridSoFar = slots.filter((s) => s.format === 'grid').length;
		const format: Slot['format'] = gridShare > 0 && gridSoFar < Math.round((i + 1) * gridShare) ? 'grid' : 'mcq';
		slots.push({ format, difficulty });
	}
	return slots;
}

const DIFFICULTY_SCALE = `Difficulty scale (match the SAT's own spread):
1 = one routine step, most students get it right.
2 = two easy steps or one step with a mild trap.
3 = a typical SAT medium question: two or three steps, one real trap.
4 = a harder module-2 question: several steps or an easy-to-miss detail.
5 = among the hardest SAT questions for this skill: careful setup, a strong trap.`;

const FORMAT_RULES = `Text formatting (every text field):
- Math goes in $...$ (inline) using KaTeX-compatible LaTeX. Display math is $$...$$.
- A literal dollar sign for money is written \\$ (backslash dollar), e.g. "\\$12.50". Never leave a bare $ that is not math.
- **bold** and *italic* are allowed. In a passage, the blank is exactly four underscores: ____
- Separate paragraphs in "explanation" with a blank line.`;

const VERIFY_RULES = `The verify predicate (math only):
- "fn" is the source of one JavaScript arrow function, e.g. "x => 3*x - 7 > 2" or "([x, y]) => y > 2*x + 1 && y <= 5".
- It runs in a sandbox with only Math and approx(a, b) (approximate equality) available. No other globals.
- mcq: "values" gives each choice's value as a JSON literal string. fn must return true for the correct choice's value and false for all three others. When choices are expressions or inequalities, encode them as JSON objects (e.g. {"op": "<", "k": -4}) and let fn compare them with the true solution you compute inside fn.
- grid: fn receives each accepted answer as a number and must return true for all of them.
- Compute the truth inside fn from the question's own numbers. Never just compare to a hard-coded answer letter.
- fn must be a direct translation of the question's condition. Never add exceptions for particular values (such as "&& x !== 1"). If a wrong choice turns out to satisfy the condition, that choice is a second correct answer: replace the choice with one that is really wrong.`;

function withoutMeta(raw: Record<string, unknown>): Record<string, unknown> {
	const { meta: _meta, ...rest } = raw;
	return rest;
}

export function generatorSystem(opts: {
	bp: Blueprint;
	techniques: TechniqueRef[];
	examples: ExistingItem[];
}): string {
	const { bp, techniques, examples } = opts;
	const isMath = bp.section === 'math';
	return `You write original practice questions for Brainhack, a free, game-like SAT prep site. Each question is played in a short timed round; a wrong answer shows a "Shortcut card" with the fastest correct method and the trap the student fell for.

Quality bar:
- The key is correct and exactly one choice can be defended.
- Every wrong choice is the result of a real, common student mistake, and its "why" names that mistake.
- Before you finish, check every wrong choice against the question and make sure it is really wrong. Two defensible answers is the worst possible flaw.
- The shortcut is valid, at most 3 short steps, and genuinely faster than the full solution. The trap names the most tempting wrong choice (trapChoice).
- Wording is clear, units are consistent, contexts are neutral and free of cultural bias.
- Questions are entirely original. Do not copy or paraphrase questions from College Board, Khan Academy, examveda or any other source. Invent fresh contexts and numbers.
- No figures, graphs or images: everything must work as text.
- Match the Digital SAT's style, length and difficulty for the skill.

${DIFFICULTY_SCALE}

${FORMAT_RULES}
${isMath ? `\n${VERIFY_RULES}\n` : '\nReading and writing items: verify is null. Put the text in "passage" with exactly one ____ blank and use the standard SAT question as the stem.\n'}
Technique cards (shortcut.technique must be one of these ids; prefer the ones the blueprint lists). Only if none fits, fill newTechnique with a new card and use its id:
${techniques.map((t) => `- ${t.id}: ${t.name}: ${t.oneLiner}`).join('\n')}

Style examples from the existing question bank (source format; your output uses the JSON schema you are given, with distractors as a list and verify values as JSON strings):
${examples.map((e) => '```yaml\n' + stringify(withoutMeta(e.raw), { lineWidth: 0 }).trim() + '\n```').join('\n\n')}`;
}

export function generatorUser(opts: {
	bp: Blueprint;
	slots: Slot[];
	avoid: string[];
}): string {
	const { bp, slots, avoid } = opts;
	const { idPrefix: _idPrefix, ...blueprint } = bp;
	return `Write ${slots.length} new question${slots.length === 1 ? '' : 's'} for this skill.

Blueprint:
\`\`\`yaml
${stringify(blueprint, { lineWidth: 0 }).trim()}
\`\`\`

Slots (one item per slot, in this order):
${slots.map((s, i) => `${i + 1}. format ${s.format}, difficulty ${s.difficulty}`).join('\n')}

Cover different subskills across the items, and use a different context or setup for each one.
${avoid.length ? `\nThese questions already exist for this skill. Do not repeat their setups, contexts or numbers:\n${avoid.map((a) => `- ${a.replace(/\s+/g, ' ').trim()}`).join('\n')}\n` : ''}
Return {"items": [...]} with exactly ${slots.length} item${slots.length === 1 ? '' : 's'}.`;
}

/** What a blind solver sees: no key, no shortcut, no trap, no explanation. */
export function solverPrompt(g: GenItem): { system: string; user: string } {
	const system =
		'You are an expert SAT test-taker. Solve the question carefully and independently. ' +
		'Math is written in LaTeX between $ signs, and \\$ is a literal dollar sign.';
	const parts: string[] = [];
	if (g.passage) parts.push(g.passage);
	parts.push(g.stem);
	if (g.format === 'mcq') {
		parts.push((g.choices ?? []).map((c) => `${c.id}) ${c.text}`).join('\n'));
		parts.push('Answer with the single letter of the correct choice.');
	} else {
		parts.push('This is a student-produced response question. Answer with a single number (an integer, decimal or fraction like 7/2).');
	}
	return { system, user: parts.join('\n\n') };
}

const CHECKLIST = `Review checklist:
1. The key is correct and exactly one answer can be defended.
2. Each distractor matches a real, common mistake, and its "why" is accurate.
3. The trap is one of the wrong choices (trapChoice), and the trap text describes how a student reaches it.
4. The shortcut is valid, at most 3 steps, and actually faster than the full solve.
5. The question matches its SAT skill and the labeled difficulty (1–5).
6. timeSec is realistic for a prepared student.
7. The wording is clear, grammatical and unambiguous; units are consistent.
8. The context is neutral and avoids cultural bias.
9. It reads as original, not a paraphrase of a known College Board, Khan Academy or examveda item.
10. The explanation is correct and complete. For math, the verify predicate really encodes the question (not a hard-coded answer).`;

export function criticSystem(bp: Blueprint): string {
	return `You are the strict final reviewer for Brainhack's SAT question bank. You check one generated question against the checklist and decide whether it can be published without a human edit.

Skill: ${bp.skill} (${bp.section}/${bp.domain}). ${bp.description}

${CHECKLIST}

${DIFFICULTY_SCALE}

Grid (student-produced response) items have no choices: for them, items 2 and 3 only ask that the trap text describes a plausible wrong numeric answer and how a student reaches it; trapChoice and distractors are null by design and are not issues.

Before judging item 1, work the question out yourself and test every choice.

Mark an issue "blocker" if it breaks checklist items 1–4, 7 or 10, or if the difficulty label is off by 2 or more. Smaller problems are "minor". pass is true only when there are no blockers. Be concrete: quote the problem text and say how to fix it. Do not invent problems; an empty issue list is fine.`;
}

export function criticUser(g: GenItem, solves: { answer: string; confidence: number }[], key: string): string {
	return `Question (JSON):
\`\`\`json
${JSON.stringify(g, null, 2)}
\`\`\`

Two independent blind solvers (who saw only the passage, stem and choices) answered: ${solves
		.map((s) => `${s.answer} (confidence ${s.confidence})`)
		.join(' and ')}. The key is ${key}.`;
}

export function reviseUser(g: GenItem, issues: string[]): string {
	return `This question failed review. Fix every issue below and return the corrected question as one item. Keep the format, skill and roughly the same difficulty; you may change anything else, including the numbers, choices or key.

If a wrong choice is also correct, replace that choice with a value that is truly wrong and comes from a real mistake. Never patch the verify predicate to exclude a choice. Re-check every choice against the question before you answer.

Issues:
${issues.map((i) => `- ${i}`).join('\n')}

Current question (JSON):
\`\`\`json
${JSON.stringify(g, null, 2)}
\`\`\``;
}
