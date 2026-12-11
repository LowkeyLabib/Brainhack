// Source schema for authored content (YAML under /content).
// The build script (scripts/build-content.ts) validates every file against these
// schemas and fails the build on any error. Keep in sync with PLAN.md §3.
import { z } from 'zod';

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase-kebab-case');
const choiceId = z.enum(['A', 'B', 'C', 'D']);

export const statusSchema = z.enum(['draft', 'checked', 'ai-verified', 'human-verified', 'template-verified', 'retired']);
export type Status = z.infer<typeof statusSchema>;

/** Statuses that are allowed into the published site. */
export const PUBLISHED_STATUSES: readonly Status[] = ['ai-verified', 'human-verified', 'template-verified'];

export const shortcutSchema = z
	.object({
		technique: slug,
		trick: z.string().min(5).max(200),
		steps: z.array(z.string().min(1).max(160)).min(1).max(3),
		trap: z.string().min(5).max(240),
		trapChoice: choiceId.optional()
	})
	.strict();

/**
 * Machine check for math questions. `fn` is a JS predicate source, e.g. "x => 3*x - 7 === 2*x + 5".
 * It must return true for the correct answer and false for every distractor.
 * mcq: `values` gives each choice's value. grid: the predicate is run on every `accept` value.
 */
export const verifySchema = z
	.object({
		fn: z.string().min(3),
		values: z.record(choiceId, z.unknown()).optional()
	})
	.strict();

export const metaSchema = z
	.object({
		author: z.string().min(1),
		status: statusSchema,
		reviewedBy: z.string().nullable().default(null)
	})
	.strict();

const baseItem = {
	id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*-\d{4}$/, 'id like sat-m-alg-lineq-0001'),
	rev: z.number().int().min(1),
	difficulty: z.number().int().min(1).max(5),
	timeSec: z.number().int().min(10).max(300),
	explanation: z.string().min(10),
	meta: metaSchema
};

export const mcqItemSchema = z
	.object({
		...baseItem,
		format: z.literal('mcq'),
		passage: z.string().optional(),
		stem: z.string().min(5),
		choices: z
			.array(z.object({ id: choiceId, text: z.string().min(1) }).strict())
			.length(4),
		answer: choiceId,
		shortcut: shortcutSchema,
		distractors: z.partialRecord(choiceId, z.string()).optional(),
		verify: verifySchema.optional()
	})
	.strict();

export const gridItemSchema = z
	.object({
		...baseItem,
		format: z.literal('grid'),
		passage: z.string().optional(),
		stem: z.string().min(5),
		answer: z
			.object({
				value: z.string().min(1),
				accept: z.array(z.string().min(1)).min(1)
			})
			.strict(),
		shortcut: shortcutSchema.omit({ trapChoice: true }),
		verify: verifySchema.omit({ values: true }).optional()
	})
	.strict();

export const matchItemSchema = z
	.object({
		...baseItem,
		format: z.literal('match'),
		prompt: z.string().min(5),
		pairs: z
			.array(z.object({ term: z.string().min(1), meaning: z.string().min(1) }).strict())
			.min(4)
			.max(6)
	})
	.strict();

export const spotErrorItemSchema = z
	.object({
		...baseItem,
		format: z.literal('spot-error'),
		segments: z.array(z.string().min(1)).min(3),
		errorIndex: z.number().int().min(0),
		fix: z.string().min(1),
		options: z.array(z.string().min(1)).min(2).max(4),
		rule: slug,
		shortcut: shortcutSchema.omit({ trapChoice: true })
	})
	.strict();

export const itemSchema = z.discriminatedUnion('format', [
	mcqItemSchema,
	gridItemSchema,
	matchItemSchema,
	spotErrorItemSchema
]);
export type SourceItem = z.infer<typeof itemSchema>;

/** One YAML file = one skill. */
export const skillFileSchema = z
	.object({
		exam: slug,
		section: slug,
		domain: slug,
		skill: slug,
		items: z.array(itemSchema).min(1)
	})
	.strict();
export type SkillFile = z.infer<typeof skillFileSchema>;

export const techniqueSchema = z
	.object({
		id: slug,
		name: z.string().min(2).max(60),
		oneLiner: z.string().min(5).max(160),
		whenToUse: z.string().min(5).max(240),
		example: z.string().min(5)
	})
	.strict();
export type SourceTechnique = z.infer<typeof techniqueSchema>;

export const taxonomySchema = z
	.object({
		exam: slug,
		name: z.string(),
		disclaimer: z.string(),
		sections: z.array(
			z
				.object({
					id: slug,
					name: z.string(),
					secPerQuestion: z.number().int().positive(),
					domains: z.array(
						z
							.object({
								id: slug,
								name: z.string(),
								blurb: z.string(),
								skills: z.array(z.object({ id: slug, name: z.string() }).strict()).min(1)
							})
							.strict()
					)
				})
				.strict()
		)
	})
	.strict();
export type Taxonomy = z.infer<typeof taxonomySchema>;
