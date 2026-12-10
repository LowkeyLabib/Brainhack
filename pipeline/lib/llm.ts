// Model client for the pipeline: structured JSON output, retries, per-role usage and cost.
// Two backends: any OpenAI-compatible /chat/completions endpoint (e.g. tokens.bd), or Anthropic.
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';
import { ANTHROPIC_PRICES, ROLES, modelsFor, provider, type Effort, type Price, type Provider, type Role } from './config.ts';

export interface Usage {
	calls: number;
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
	usd: number;
	bdt: number;
}

export const emptyUsage = (): Usage => ({ calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, usd: 0, bdt: 0 });

export function addUsage(a: Usage, b: Usage): Usage {
	return {
		calls: a.calls + b.calls,
		input: a.input + b.input,
		output: a.output + b.output,
		cacheRead: a.cacheRead + b.cacheRead,
		cacheWrite: a.cacheWrite + b.cacheWrite,
		usd: a.usd + b.usd,
		bdt: a.bdt + b.bdt
	};
}

export class CallError extends Error {}

class HttpError extends Error {
	status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

interface ModelInfo {
	price: Price | null;
	reasoning: boolean;
}

export interface CallOpts {
	system: string;
	user: string;
	cacheSystem?: boolean;
	effort?: Effort;
	/** Pick a specific model from the role's list (e.g. the k-th blind solver). */
	modelIndex?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The JSON Schema the Anthropic SDK derives from a Zod schema (strict: all required, no extra keys). */
export function jsonSchemaOf(schema: z.ZodType): Record<string, unknown> {
	return (zodOutputFormat(schema) as unknown as { schema: Record<string, unknown> }).schema;
}

/** Pull a JSON object out of a reply that may wrap it in prose or a code fence. */
export function extractJson(text: string): unknown {
	const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
	const body = (fenced ? fenced[1]! : text).trim();
	try {
		return JSON.parse(body);
	} catch {
		const start = body.indexOf('{');
		const end = body.lastIndexOf('}');
		if (start >= 0 && end > start) return JSON.parse(body.slice(start, end + 1));
		throw new CallError('reply was not valid JSON');
	}
}

export class Llm {
	readonly provider: Provider = provider();
	readonly usage: Record<Role, Usage> = {
		generate: emptyUsage(),
		revise: emptyUsage(),
		solve: emptyUsage(),
		critic: emptyUsage()
	};
	private maxCost: number;
	/** Called after every API call with that call's cost, so spend is logged even if the run is killed. */
	onCost: ((usd: number) => void) | null = null;
	private models = new Map<string, ModelInfo>();
	private noSchemaFormat = new Set<string>(); // models whose endpoint rejected json_schema
	private anthropic: Anthropic | null = null;
	private baseUrl = (process.env.LLM_BASE_URL ?? '').replace(/\/+$/, '');
	private apiKey = process.env.LLM_API_KEY ?? '';

	constructor(maxCost: number) {
		this.maxCost = maxCost;
		if (this.provider === 'anthropic') {
			this.anthropic = new Anthropic({ maxRetries: 4 });
			for (const [id, price] of Object.entries(ANTHROPIC_PRICES)) this.models.set(id, { price, reasoning: true });
		}
	}

	/** Fetch the model list (prices, reasoning support) and confirm every configured model exists. */
	async init(): Promise<void> {
		if (this.provider !== 'openai') return;
		if (!this.baseUrl || !this.apiKey) throw new CallError('LLM_BASE_URL and LLM_API_KEY must be set in .env');
		const res = await fetch(`${this.baseUrl}/models`, {
			headers: { Authorization: `Bearer ${this.apiKey}` },
			signal: AbortSignal.timeout(30_000)
		});
		if (!res.ok) throw new HttpError(res.status, `GET /models: ${res.status} ${(await res.text()).slice(0, 300)}`);
		const body = (await res.json()) as {
			data: { id: string; reasoning?: boolean; pricing?: Record<string, number>; pricing_bdt?: Record<string, number> }[];
		};
		for (const m of body.data ?? []) {
			const p = m.pricing;
			this.models.set(m.id, {
				reasoning: Boolean(m.reasoning),
				price: p
					? {
							input: p.input ?? 0,
							output: p.output ?? 0,
							cacheRead: p.cache_read ?? p.input ?? 0,
							cacheWrite: p.cache_write ?? p.input ?? 0,
							bdtInput: m.pricing_bdt?.input,
							bdtOutput: m.pricing_bdt?.output
						}
					: null
			});
		}
		const wanted = (['generate', 'revise', 'critic', 'solve'] as Role[]).flatMap(modelsFor);
		const missing = [...new Set(wanted)].filter((m) => !this.models.has(m));
		if (missing.length) {
			throw new CallError(`model(s) not available on this key: ${missing.join(', ')}. Available: ${[...this.models.keys()].join(', ')}`);
		}
	}

	modelFor(role: Role, index = 0): string {
		const list = modelsFor(role);
		return list[index % list.length]!;
	}

	priceOf(model: string): Price | null {
		return this.models.get(model)?.price ?? null;
	}

	totalUsage(): Usage {
		return Object.values(this.usage).reduce(addUsage, emptyUsage());
	}

	totalCost(): number {
		return this.totalUsage().usd;
	}

	private record(role: Role, model: string, t: { input: number; output: number; cacheRead: number; cacheWrite: number }) {
		const u = this.usage[role];
		const p = this.priceOf(model);
		u.calls++;
		u.input += t.input;
		u.output += t.output;
		u.cacheRead += t.cacheRead;
		u.cacheWrite += t.cacheWrite;
		if (p) {
			const usd = (t.input * p.input + t.output * p.output + t.cacheRead * p.cacheRead + t.cacheWrite * p.cacheWrite) / 1e6;
			u.usd += usd;
			this.onCost?.(usd);
			if (p.bdtInput != null && p.bdtOutput != null) {
				// Cached tokens are billed at the input rate here: a slight over-estimate.
				u.bdt += ((t.input + t.cacheRead + t.cacheWrite) * p.bdtInput + t.output * p.bdtOutput) / 1e6;
			}
		}
	}

	async call<S extends z.ZodType>(role: Role, schema: S, opts: CallOpts): Promise<z.infer<S>> {
		if (this.totalCost() >= this.maxCost) {
			throw new CallError(`budget reached ($${this.totalCost().toFixed(2)} of $${this.maxCost}); stopping`);
		}
		const model = this.modelFor(role, opts.modelIndex);
		const raw = this.provider === 'anthropic' ? await this.callAnthropic(role, model, schema, opts) : await this.callOpenAI(role, model, schema, opts);
		const r = (schema as z.ZodType).safeParse(raw);
		if (!r.success) {
			throw new CallError(`${role} (${model}): output did not match the schema: ${r.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
		}
		return r.data as z.infer<S>;
	}

	private async callAnthropic(role: Role, model: string, schema: z.ZodType, opts: CallOpts): Promise<unknown> {
		const { maxTokens } = ROLES[role];
		const effort = opts.effort ?? ROLES[role].effort;
		const stream = this.anthropic!.messages.stream({
			model,
			max_tokens: maxTokens,
			system: [{ type: 'text', text: opts.system, ...(opts.cacheSystem ? { cache_control: { type: 'ephemeral' as const } } : {}) }],
			messages: [{ role: 'user', content: opts.user }],
			output_config: { effort, format: zodOutputFormat(schema) }
		});
		const msg = await stream.finalMessage();
		this.record(role, model, {
			input: msg.usage.input_tokens,
			output: msg.usage.output_tokens,
			cacheRead: msg.usage.cache_read_input_tokens ?? 0,
			cacheWrite: msg.usage.cache_creation_input_tokens ?? 0
		});
		if (msg.stop_reason === 'refusal') throw new CallError(`${role}: the model declined (refusal)`);
		if (msg.stop_reason === 'max_tokens') throw new CallError(`${role}: output hit max_tokens (${maxTokens})`);
		const parsed = (msg as { parsed_output?: unknown }).parsed_output;
		if (parsed == null) throw new CallError(`${role}: no parsable structured output`);
		return parsed;
	}

	private async callOpenAI(role: Role, model: string, schema: z.ZodType, opts: CallOpts): Promise<unknown> {
		const { maxTokens } = ROLES[role];
		const effort = opts.effort ?? ROLES[role].effort;
		const info = this.models.get(model);
		const jsonSchema = jsonSchemaOf(schema);
		const useSchemaFormat = !this.noSchemaFormat.has(model);
		const system = useSchemaFormat
			? opts.system
			: `${opts.system}\n\nReply with only one JSON object that matches this JSON Schema, with no other text:\n${JSON.stringify(jsonSchema)}`;
		const body: Record<string, unknown> = {
			model,
			max_tokens: maxTokens,
			messages: [
				{ role: 'system', content: system },
				{ role: 'user', content: opts.user }
			],
			response_format: useSchemaFormat
				? { type: 'json_schema', json_schema: { name: `${role}_output`, strict: true, schema: jsonSchema } }
				: { type: 'json_object' }
		};
		if (info?.reasoning) body.reasoning_effort = effort === 'xhigh' || effort === 'max' ? 'high' : effort;

		let lastErr: unknown;
		for (let attempt = 0; attempt < 5; attempt++) {
			if (attempt) await sleep(Math.min(30_000, 2000 * 2 ** (attempt - 1)) + Math.random() * 1000);
			try {
				const res = await fetch(`${this.baseUrl}/chat/completions`, {
					method: 'POST',
					headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
					body: JSON.stringify(body),
					signal: AbortSignal.timeout(15 * 60_000)
				});
				const text = await res.text();
				if (!res.ok) {
					// Endpoint can't do json_schema for this model: fall back to JSON mode + schema in the prompt, once.
					if (res.status === 400 && useSchemaFormat && /response_format|json_schema|schema/i.test(text)) {
						this.noSchemaFormat.add(model);
						return this.callOpenAI(role, model, schema, opts);
					}
					throw new HttpError(res.status, `${res.status}: ${text.slice(0, 400)}`);
				}
				const data = JSON.parse(text) as {
					choices?: { message?: { content?: string | null; refusal?: string | null }; finish_reason?: string }[];
					usage?: {
						prompt_tokens?: number;
						completion_tokens?: number;
						prompt_tokens_details?: { cached_tokens?: number; cache_write_tokens?: number };
					};
				};
				const cached = data.usage?.prompt_tokens_details?.cached_tokens ?? 0;
				const written = data.usage?.prompt_tokens_details?.cache_write_tokens ?? 0;
				this.record(role, model, {
					input: Math.max(0, (data.usage?.prompt_tokens ?? 0) - cached - written),
					output: data.usage?.completion_tokens ?? 0,
					cacheRead: cached,
					cacheWrite: written
				});
				const choice = data.choices?.[0];
				if (choice?.message?.refusal) throw new CallError(`${role} (${model}) refused: ${choice.message.refusal}`);
				if (choice?.finish_reason === 'length') throw new CallError(`${role} (${model}): output hit max_tokens (${maxTokens})`);
				const content = choice?.message?.content;
				if (!content) throw new CallError(`${role} (${model}): empty reply (finish_reason ${choice?.finish_reason ?? 'none'})`);
				return extractJson(content);
			} catch (err) {
				lastErr = err;
				const retryable =
					(err instanceof HttpError && (err.status === 408 || err.status === 409 || err.status === 429 || err.status >= 500)) ||
					(err instanceof TypeError) || // network failure
					(err as Error)?.name === 'TimeoutError';
				if (!retryable) throw err;
			}
		}
		throw lastErr;
	}
}

/** Turn errors into one readable line. */
export function describeError(err: unknown): string {
	if (err instanceof HttpError) {
		if (err.status === 401) return 'authentication failed: check LLM_API_KEY in .env';
		if (err.status === 402) return `payment required: the key's balance may be empty (${err.message})`;
		if (err.status === 404) return `not found: check LLM_BASE_URL and model ids (${err.message})`;
		return `API error ${err.message}`;
	}
	if (err instanceof Anthropic.AuthenticationError) return 'authentication failed: check ANTHROPIC_API_KEY in .env';
	if (err instanceof Anthropic.RateLimitError) return 'rate limited (retries exhausted); try again later';
	if (err instanceof Anthropic.APIError) return `API error ${err.status ?? ''}: ${err.message}`;
	return (err as Error)?.message ?? String(err);
}
