// Deterministic checks. Reuses the site's own compiler (schema, verify predicates,
// unique choices, trap ≠ answer, KaTeX rendering, technique exists) and adds
// pipeline-only rules plus a near-duplicate check.
import { compileContent } from '../../scripts/lib/compile.ts';
import { techniqueSchema } from '../../src/lib/content/schema.ts';
import type { ContentTree } from './content.ts';
import type { Blueprint, GenItem, SourceDraft } from './schemas.ts';

export interface CheckResult {
	ok: boolean;
	errors: string[];
}

/** Words → set of adjacent word pairs. Numbers stay in, so "3x > 7" and "5x > 9" differ. */
export function bigrams(text: string): Set<string> {
	const words = text
		.toLowerCase()
		.replace(/\\[a-z]+/g, ' ')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	const out = new Set<string>();
	for (let i = 0; i < words.length - 1; i++) out.add(`${words[i]} ${words[i + 1]}`);
	if (words.length === 1) out.add(words[0]!);
	return out;
}

export function similarity(a: string, b: string): number {
	const x = bigrams(a);
	const y = bigrams(b);
	if (!x.size || !y.size) return 0;
	let inter = 0;
	for (const g of x) if (y.has(g)) inter++;
	return inter / (x.size + y.size - inter);
}

export function nearestDuplicate(
	text: string,
	pool: { id: string; text: string }[]
): { id: string; score: number } | null {
	let best: { id: string; score: number } | null = null;
	for (const p of pool) {
		const s = similarity(text, p.text);
		if (!best || s > best.score) best = { id: p.id, score: s };
	}
	return best;
}

/** Validate one candidate item in isolation against the real taxonomy + techniques. */
export function checkItem(
	draft: SourceDraft,
	gen: GenItem,
	bp: Blueprint,
	tree: ContentTree,
	extraTechniques: unknown[]
): CheckResult {
	const errors: string[] = [];

	const techFiles = extraTechniques.length
		? [...tree.techniques, { path: 'pipeline/new-techniques', data: extraTechniques }]
		: tree.techniques;
	const result = compileContent({
		taxonomies: tree.taxonomies,
		techniques: techFiles,
		skills: [
			{
				path: `content/${bp.exam}/${bp.section}/${bp.skill}.yaml`,
				data: { exam: bp.exam, section: bp.section, domain: bp.domain, skill: bp.skill, items: [draft] }
			}
		]
	});
	errors.push(...result.errors.map((e) => e.replace(/^content\/\S+ /, '')));

	if (bp.section === 'math' && !gen.verify) errors.push('math items need a verify predicate');
	if (gen.format === 'mcq') {
		if (!gen.shortcut.trapChoice) errors.push('mcq items need shortcut.trapChoice (the wrong choice the trap leads to)');
		const wrong = (['A', 'B', 'C', 'D'] as const).filter((c) => c !== gen.answer.trim());
		const covered = new Set((gen.distractors ?? []).map((d) => d.choice));
		const missing = wrong.filter((c) => !covered.has(c));
		if (missing.length) errors.push(`distractors missing for ${missing.join(', ')}`);
	} else if (gen.shortcut.trapChoice) {
		errors.push('grid items must not set trapChoice');
	}
	if (bp.section === 'rw') {
		const blanks = (gen.passage ?? '').split('____').length - 1;
		if (blanks !== 1) errors.push(`passage must contain exactly one ____ blank (found ${blanks})`);
	}
	if (gen.newTechnique) {
		const r = techniqueSchema.safeParse(gen.newTechnique);
		if (!r.success) errors.push(`newTechnique invalid: ${r.error.issues.map((i) => i.message).join('; ')}`);
	}
	return { ok: errors.length === 0, errors };
}
