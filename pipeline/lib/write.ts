// Append accepted items (and any new technique cards) to the content YAML, and write the run report.
import fs from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'yaml';
import { CONTENT_DIR, ROLES, modelsFor, type Role } from './config.ts';
import { addUsage, emptyUsage, type Usage } from './llm.ts';
import type { Blueprint, SourceDraft } from './schemas.ts';

/** Next free sequence number for `prefix` across the skill file. */
export function nextSeq(file: string, prefix: string): number {
	if (!fs.existsSync(file)) return 1;
	const text = fs.readFileSync(file, 'utf8');
	let max = 0;
	for (const m of text.matchAll(new RegExp(`\\b${prefix}-(\\d{4})\\b`, 'g'))) max = Math.max(max, Number(m[1]));
	return max + 1;
}

export const formatId = (prefix: string, n: number) => `${prefix}-${String(n).padStart(4, '0')}`;

/** Serialize one item as a YAML sequence entry indented under `items:`. */
export function itemYaml(item: SourceDraft, flags: string[] = []): string {
	const body = stringify([item], { lineWidth: 0 })
		.trimEnd()
		.split('\n')
		.map((l) => `  ${l}`)
		.join('\n');
	const notes = flags.map((f) => `  # flag: ${f.replace(/\s+/g, ' ')}`).join('\n');
	return `${notes ? notes + '\n' : ''}${body}\n`;
}

export function appendItems(file: string, bp: Blueprint, entries: { item: SourceDraft; flags: string[] }[]): void {
	if (!entries.length) return;
	let text = fs.existsSync(file)
		? fs.readFileSync(file, 'utf8')
		: `exam: ${bp.exam}\nsection: ${bp.section}\ndomain: ${bp.domain}\nskill: ${bp.skill}\nitems:\n`;
	if (!text.endsWith('\n')) text += '\n';
	const isEmptyList = /items:\s*$/.test(text);
	text += entries.map((e, i) => (i === 0 && isEmptyList ? '' : '\n') + itemYaml(e.item, e.flags)).join('');
	// Round-trip check before touching disk: the file must still parse to the same items.
	const parsed = parse(text) as { items: { id: string }[] };
	for (const e of entries) {
		if (!parsed.items.some((x) => x.id === e.item.id)) throw new Error(`YAML round-trip lost ${e.item.id}`);
	}
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, text);
}

export function appendTechniques(exam: string, techniques: Record<string, unknown>[]): void {
	if (!techniques.length) return;
	const file = path.join(CONTENT_DIR, 'techniques', `${exam}.yaml`);
	let text = fs.readFileSync(file, 'utf8');
	if (!text.endsWith('\n')) text += '\n';
	text += '\n' + stringify(techniques, { lineWidth: 0 }).replace(/\n- /g, '\n\n- ');
	parse(text);
	fs.writeFileSync(file, text);
}

export interface ItemOutcome {
	id: string;
	format: string;
	difficulty: number;
	outcome: 'ai-verified' | 'rejected';
	attempts: number;
	solves: string[];
	key: string;
	flags: string[];
	stem: string;
}

const money = (n: number) => (n > 0 && n < 0.1 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`);

export function writeReport(opts: {
	file: string;
	bp: Blueprint;
	requested: number;
	startedAt: Date;
	outcomes: ItemOutcome[];
	usage: Record<Role, Usage>;
	errors: string[];
	remainingItems: number;
	provider: string;
}): string {
	const { bp, outcomes, usage } = opts;
	const total = Object.values(usage).reduce(addUsage, emptyUsage());
	const cost = total.usd;
	const verified = outcomes.filter((o) => o.outcome === 'ai-verified').length;
	const rejected = outcomes.filter((o) => o.outcome === 'rejected').length;
	const generated = outcomes.length;
	const perGenerated = generated ? cost / generated : 0;
	const perVerified = verified ? cost / verified : 0;
	const minutes = (Date.now() - opts.startedAt.getTime()) / 60000;

	const lines: string[] = [];
	lines.push(`# Pipeline run: ${bp.skill}`, '');
	lines.push(`- Started: ${opts.startedAt.toISOString()} (${minutes.toFixed(1)} min)`);
	lines.push(`- Provider: ${opts.provider}. Models: ${(Object.keys(ROLES) as Role[]).map((r) => `${r} \`${modelsFor(r).join('` + `')}\` (effort ${ROLES[r].effort})`).join('; ')}`);
	lines.push(`- Requested ${opts.requested}, generated ${generated}: **${verified} published (ai-verified)**, ${rejected} rejected automatically`);
	lines.push(`- Cost: **${money(cost)}**${total.bdt ? ` (about ৳${total.bdt.toFixed(2)})` : ''}, ${money(perGenerated)} per generated item, ${money(perVerified)} per ai-verified item`);
	if (opts.remainingItems > 0 && perVerified > 0) {
		const proj = perVerified * opts.remainingItems;
		lines.push(
			`- Projection for ${opts.remainingItems} more published items at this rate: ${money(proj)}${total.bdt && verified ? ` (about ৳${((total.bdt / verified) * opts.remainingItems).toFixed(0)})` : ''}`
		);
	}
	lines.push('');

	lines.push('## Items', '', '| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |', '|---|---|---|---|---|---|---|---|');
	for (const o of outcomes) {
		const stem = o.stem.replace(/\s+/g, ' ').replace(/\|/g, '\\|').slice(0, 90);
		lines.push(`| ${o.id} | ${o.format} | ${o.difficulty} | ${o.outcome} | ${o.attempts} | ${o.key} | ${o.solves.join(', ')} | ${stem} |`);
	}
	lines.push('');

	const flagged = outcomes.filter((o) => o.flags.length);
	if (flagged.length) {
		lines.push('## Rejection reasons and critic notes', '');
		for (const o of flagged) {
			lines.push(`### ${o.id} (${o.outcome})`, '');
			for (const f of o.flags) lines.push(`- ${f}`);
			lines.push('');
		}
	}

	if (opts.errors.length) {
		lines.push('## Errors', '');
		for (const e of opts.errors) lines.push(`- ${e}`);
		lines.push('');
	}

	lines.push('## Token usage', '', '| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |', '|---|---|---|---|---|---|---|');
	for (const role of Object.keys(usage) as Role[]) {
		const u = usage[role];
		lines.push(`| ${role} | ${u.calls} | ${u.input} | ${u.output} | ${u.cacheRead} | ${u.cacheWrite} | ${money(u.usd)} |`);
	}
	lines.push(`| **total** | ${total.calls} | ${total.input} | ${total.output} | ${total.cacheRead} | ${total.cacheWrite} | **${money(cost)}** |`);
	lines.push('', 'Prices come from the endpoint\'s own model list (USD per million tokens).', '');

	const text = lines.join('\n');
	fs.mkdirSync(path.dirname(opts.file), { recursive: true });
	fs.writeFileSync(opts.file, text);
	return text;
}
