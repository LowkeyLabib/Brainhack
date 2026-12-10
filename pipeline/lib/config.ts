// Shared settings for the authoring pipeline. Runs locally only; never imported by the site.
//
// Provider is chosen by LLM_PROVIDER in .env:
//   openai    → any OpenAI-compatible endpoint (LLM_BASE_URL + LLM_API_KEY), e.g. tokens.bd
//   anthropic → Anthropic's API (ANTHROPIC_API_KEY), every role on claude-opus-5-5
// Models per role can be overridden with LLM_MODEL_GENERATE / _REVISE / _CRITIC / _SOLVE
// (_SOLVE is a comma-separated list; the two blind solves rotate through it).
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const CONTENT_DIR = path.join(ROOT, 'content');
export const BLUEPRINT_DIR = path.join(ROOT, 'pipeline/blueprints');
export const REPORT_DIR = path.join(ROOT, 'pipeline/reports');

export type Provider = 'openai' | 'anthropic';
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export type Role = 'generate' | 'revise' | 'solve' | 'critic';

export function provider(): Provider {
	const p = (process.env.LLM_PROVIDER ?? '').toLowerCase();
	if (p === 'openai' || p === 'anthropic') return p;
	return process.env.LLM_BASE_URL ? 'openai' : 'anthropic';
}

const DEFAULT_MODELS: Record<Provider, Record<Role, string[]>> = {
	openai: {
		// Gemini 3.8 Flash reasons deeply (thousands of reasoning tokens) and writes the most careful items.
		generate: ['google/gemini-3.8-flash'],
		revise: ['google/gemini-3.8-flash'],
		critic: ['google/gemini-3.8-flash'],
		// Blind solvers come from two other model families, so their mistakes are independent of the generator's.
		solve: ['openai/gpt-6-luna', 'deepseek-ai/deepseek-v4.1-flash-1017']
	},
	anthropic: {
		generate: ['claude-opus-5-5'],
		revise: ['claude-opus-5-5'],
		critic: ['claude-opus-5-5'],
		solve: ['claude-opus-5-5']
	}
};

export function modelsFor(role: Role): string[] {
	const env = process.env[`LLM_MODEL_${role.toUpperCase()}`];
	if (env) return env.split(',').map((s) => s.trim()).filter(Boolean);
	return DEFAULT_MODELS[provider()][role];
}

/** Model whose name goes into each item's meta.author. */
export const author = () => `ai:${modelsFor('generate')[0]}`;

/** Price per million tokens. For OpenAI-compatible endpoints this is read from GET /models at startup. */
export interface Price {
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
	/** Bangladeshi taka per million tokens, when the endpoint lists it. */
	bdtInput?: number;
	bdtOutput?: number;
}

/** Anthropic list prices (real-time API; Batch API is half). */
export const ANTHROPIC_PRICES: Record<string, Price> = {
	'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 }
};

/** Per-role call settings. Effort is passed only to models that support reasoning control. */
export const ROLES: Record<Role, { effort: Effort; maxTokens: number }> = {
	generate: { effort: 'high', maxTokens: 48000 },
	revise: { effort: 'high', maxTokens: 24000 },
	solve: { effort: 'medium', maxTokens: 12000 },
	critic: { effort: 'high', maxTokens: 16000 }
};

/** Published items each skill should reach (PLAN.md §6: ~600 items over 30 skills). */
export const TARGET_PER_SKILL = 20;

/** Format and difficulty mix used for auto-generated blueprints (per 20 items). */
export const MIX = {
	math: { formats: { mcq: 14, grid: 6 }, difficulty: { '1': 3, '2': 4, '3': 6, '4': 5, '5': 2 } },
	rw: { formats: { mcq: 20, grid: 0 }, difficulty: { '1': 3, '2': 4, '3': 6, '4': 5, '5': 2 } }
} as const;

/** Revision attempts after a failure; every check reruns after each. Still failing → rejected. */
export const MAX_REVISIONS = 2;

/** Items at or above this difficulty are boss-level: they need a third blind solve (choices shuffled). */
export const BOSS_DIFFICULTY = 5;

const envNumber = (name: string, fallback: number) => {
	const v = Number(process.env[name]);
	return Number.isFinite(v) && v > 0 ? v : fallback;
};
/** Hard cap for one run, in USD. Override with PIPELINE_MAX_RUN_USD. */
export const MAX_RUN_USD = () => envNumber('PIPELINE_MAX_RUN_USD', 5);
/** Hard cap across all runs (pipeline/reports/ledger.jsonl), in USD. Override with PIPELINE_BUDGET_USD. */
export const BUDGET_USD = () => envNumber('PIPELINE_BUDGET_USD', 50);

/** Items per generation call. Smaller chunks limit the damage of one bad response. */
export const CHUNK_SIZE = 5;
/** Items processed (checks, solves, critic) in parallel. */
export const CONCURRENCY = 4;
/** Word-bigram Jaccard similarity at or above this counts as a near-duplicate. */
export const DUP_THRESHOLD = 0.6;
