// Structured-output schemas for each model role, plus the blueprint schema and the
// mapping from a generated item to the content source format (src/lib/content/schema.ts).
// Output schemas avoid open-ended maps (z.record / z.unknown) because structured outputs
// need concrete JSON Schema; per-choice values travel as JSON strings instead.
import { z } from 'zod';
import { author } from './config.ts';

const choiceId = z.enum(['A', 'B', 'C', 'D']);
export type ChoiceId = z.infer<typeof choiceId>;

export const blueprintSchema = z
	.object({
		exam: z.string(),
		section: z.string(),
		domain: z.string(),
		skill: z.string(),
		idPrefix: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
		description: z.string(),
		subskills: z.array(z.string()).min(1),
		techniques: z.array(z.string()).min(1),
		traps: z.array(z.string()).min(1),
		formats: z.object({ mcq: z.number().int().min(0), grid: z.number().int().min(0) }).strict(),
		difficulty: z.partialRecord(z.enum(['1', '2', '3', '4', '5']), z.number().int().min(0)),
		notes: z.array(z.string()).default([])
	})
	.strict();
export type Blueprint = z.infer<typeof blueprintSchema>;

export const newTechniqueSchema = z.object({
	id: z.string().describe('lowercase-kebab-case id, not already in the technique list'),
	name: z.string().describe('2–60 chars'),
	oneLiner: z.string().describe('5–160 chars'),
	whenToUse: z.string().describe('5–240 chars'),
	example: z.string()
});

export const genItemSchema = z.object({
	format: z.enum(['mcq', 'grid']),
	difficulty: z.number().int().describe('1 (easiest) to 5 (hardest)'),
	timeSec: z.number().int().describe('Realistic seconds for a prepared student, 10–300'),
	passage: z.string().nullable().describe('Text shown above the question, or null'),
	stem: z.string(),
	choices: z
		.array(z.object({ id: choiceId, text: z.string() }))
		.nullable()
		.describe('mcq: exactly four choices A, B, C, D in that order. grid: null'),
	workings: z
		.string()
		.describe(
			'Not shown to students. Solve the question yourself step by step, then test every choice (mcq) and confirm exactly one is correct. Write this before the answer.'
		),
	answer: z.string().describe('mcq: the correct letter. grid: the canonical numeric answer, e.g. "12" or "7/2"'),
	accept: z
		.array(z.string())
		.nullable()
		.describe('grid: every accepted equal form, e.g. ["7/2", "3.5"]. mcq: null'),
	shortcut: z.object({
		technique: z.string().describe('An id from the technique list, or newTechnique.id'),
		trick: z.string().describe('One sentence, at most 200 chars'),
		steps: z.array(z.string()).describe('1–3 steps, each at most 160 chars'),
		trap: z.string().describe('The most tempting mistake, at most 240 chars'),
		trapChoice: choiceId.nullable().describe('mcq: the wrong choice the trap leads to. grid: null')
	}),
	distractors: z
		.array(z.object({ choice: choiceId, why: z.string() }))
		.nullable()
		.describe('mcq: one entry per wrong choice naming the mistake that produces it. grid: null'),
	explanation: z.string().describe('The full worked solution; paragraphs separated by a blank line'),
	verify: z
		.object({
			fn: z.string().describe('JS arrow-function source returning true only for the correct value'),
			values: z
				.object({ A: z.string(), B: z.string(), C: z.string(), D: z.string() })
				.nullable()
				.describe('mcq: each choice\'s value as a JSON literal, e.g. "4", "[1,2]", "{\\"op\\":\\">=\\",\\"k\\":4}". grid: null')
		})
		.nullable()
		.describe('Required for math. null for reading and writing'),
	newTechnique: newTechniqueSchema.nullable().describe('Only when no listed technique fits; otherwise null')
});
export type GenItem = z.infer<typeof genItemSchema>;

export const genBatchSchema = z.object({ items: z.array(genItemSchema) });

export const solveSchema = z.object({
	work: z.string().describe('Solve step by step. For multiple choice, test every choice. Write this before the answer.'),
	answer: z.string().describe('mcq: a single letter A–D. grid: a single number'),
	confidence: z.number().describe('0 to 1'),
	reasoning: z.string().describe('The deciding reason, at most two sentences')
});
export type Solve = z.infer<typeof solveSchema>;

export const criticSchema = z.object({
	analysis: z
		.string()
		.describe(
			'Before judging: solve the question yourself, test every choice, check the shortcut steps and the verify predicate, then go through the checklist line by line.'
		),
	pass: z.boolean().describe('true only if there are no blocker issues'),
	issues: z.array(
		z.object({
			severity: z.enum(['blocker', 'minor']),
			check: z.string().describe('Which checklist line this is about'),
			detail: z.string()
		})
	),
	difficultyEstimate: z.number().int().describe('Your own 1–5 rating')
});
export type Critique = z.infer<typeof criticSchema>;

/** A source-format item ready for YAML (key order matches the hand-written files). */
export type SourceDraft = Record<string, unknown> & { id: string; format: 'mcq' | 'grid' };

export function parseValue(json: string): unknown {
	try {
		return JSON.parse(json);
	} catch {
		return json; // the predicate will see the raw string; checks will catch a mismatch
	}
}

/** Convert a generated item into the content source format. Validation happens later. */
export function toSource(g: GenItem, id: string, status: 'ai-verified' | 'checked'): SourceDraft {
	const shortcut: Record<string, unknown> = {
		technique: g.shortcut.technique,
		trick: g.shortcut.trick,
		steps: g.shortcut.steps,
		trap: g.shortcut.trap
	};
	const out: SourceDraft = {
		id,
		rev: 1,
		difficulty: g.difficulty,
		timeSec: g.timeSec,
		format: g.format
	};
	if (g.passage && g.passage.trim()) out.passage = g.passage;
	out.stem = g.stem;
	if (g.format === 'mcq') {
		out.choices = (g.choices ?? []).map((c) => ({ id: c.id, text: c.text }));
		out.answer = g.answer.trim();
		if (g.shortcut.trapChoice) shortcut.trapChoice = g.shortcut.trapChoice;
		out.shortcut = shortcut;
		if (g.distractors?.length) {
			out.distractors = Object.fromEntries(
				g.distractors.filter((d) => d.choice !== out.answer).map((d) => [d.choice, d.why])
			);
		}
	} else {
		const accept = g.accept?.length ? g.accept : [g.answer];
		out.answer = { value: g.answer.trim(), accept: accept.map((a) => a.trim()) };
		out.shortcut = shortcut;
	}
	out.explanation = g.explanation;
	if (g.verify) {
		const v: Record<string, unknown> = { fn: g.verify.fn };
		if (g.format === 'mcq' && g.verify.values) {
			v.values = Object.fromEntries(Object.entries(g.verify.values).map(([k, s]) => [k, parseValue(s)]));
		}
		out.verify = v;
	}
	out.meta = { author: author(), status, reviewedBy: null };
	return out;
}
