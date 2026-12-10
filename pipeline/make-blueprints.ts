// Write a blueprint for every taxonomy skill that doesn't have one yet (fully automatic).
// The writer model drafts subskills, traps and notes, picks techniques from the existing
// cards and may add new technique cards; format and difficulty mixes are fixed here.
//
//   node --env-file-if-exists=.env pipeline/make-blueprints.ts [--exam sat] [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parse, stringify } from 'yaml';
import { z } from 'zod';
import { renderRich } from '../scripts/lib/render.ts';
import { techniqueSchema, taxonomySchema } from '../src/lib/content/schema.ts';
import { BLUEPRINT_DIR, MIX } from './lib/config.ts';
import { existingItems, loadContent, techniqueList } from './lib/content.ts';
import { Llm, describeError } from './lib/llm.ts';
import { blueprintSchema, newTechniqueSchema } from './lib/schemas.ts';
import { appendTechniques } from './lib/write.ts';
import { openBudget } from './lib/budget.ts';

const { values: args } = parseArgs({
	options: { exam: { type: 'string', default: 'sat' }, 'dry-run': { type: 'boolean', default: false } }
});
const exam = args.exam!;

const DOMAIN_ABBR: Record<string, string> = {
	algebra: 'alg',
	'advanced-math': 'adv',
	'problem-solving-data': 'psd',
	'geometry-trig': 'geo',
	conventions: 'con',
	vocabulary: 'voc'
};
const SECTION_ABBR: Record<string, string> = { math: 'm', rw: 'rw' };

const draftSchema = z.object({
	skillAbbr: z.string().describe('2–6 lowercase letters abbreviating the skill, e.g. "quad" for quadratic functions'),
	description: z.string().describe('2–3 sentences: what this Digital SAT skill tests and the usual question shape'),
	subskills: z.array(z.string()).describe('4–7 concrete question types within the skill'),
	techniques: z.array(z.string()).describe('2–5 technique ids from the list (or from newTechniques) that solve these questions fastest'),
	newTechniques: z
		.array(newTechniqueSchema)
		.describe('0–3 new technique cards, only for shortcuts the list does not already cover'),
	traps: z.array(z.string()).describe('3–6 common student mistakes on this skill'),
	notes: z.array(z.string()).describe('2–5 writing rules specific to this skill (format, what to avoid)')
});

const root = path.join(BLUEPRINT_DIR, exam);
fs.mkdirSync(root, { recursive: true });
const tree = loadContent();
const tax = tree.taxonomies.map((f) => taxonomySchema.parse(f.data)).find((t) => t.exam === exam);
if (!tax) throw new Error(`no taxonomy for ${exam}`);

const usedPrefixes = new Set<string>();
for (const e of existingItems(tree)) usedPrefixes.add(e.id.replace(/-\d{4}$/, ''));
for (const f of fs.readdirSync(root)) {
	const bp = parse(fs.readFileSync(path.join(root, f), 'utf8')) as { idPrefix?: string };
	if (bp.idPrefix) usedPrefixes.add(bp.idPrefix);
}

const missing = tax.sections.flatMap((s) =>
	s.domains.flatMap((d) =>
		d.skills
			.filter((k) => !fs.existsSync(path.join(root, `${k.id}.yaml`)))
			.map((k) => ({ section: s, domain: d, skill: k }))
	)
);
console.log(`${missing.length} skill(s) need a blueprint.`);
if (!missing.length || args['dry-run']) {
	for (const m of missing) console.log(`  ${m.section.id}/${m.domain.id}/${m.skill.id}`);
	process.exit(0);
}

const example = fs.readFileSync(path.join(root, 'linear-inequalities.yaml'), 'utf8');
const exampleRw = fs.readFileSync(path.join(root, 'pronoun-agreement.yaml'), 'utf8');
const budget = openBudget();
const llm = new Llm(budget.runCap);
budget.attach(llm, 'blueprints');
await llm.init();

let made = 0;
for (const { section, domain, skill } of missing) {
	const techniques = techniqueList(loadContent());
	const known = new Set(techniques.map((t) => t.id));
	const sys = `You plan question banks for Brainhack, a free game-like Digital SAT prep site. You write a blueprint for one skill. A separate writer will use it to produce original practice questions, so be concrete and accurate about what the real Digital SAT tests for this skill and how hard questions get.

Rules for every blueprint:
- Questions must work as text only: no figures, graphs, tables drawn as images. Describe a figure in words or ask about equations, values and points instead. Data can be given as a short list or an inline table in text.
- Math questions are multiple choice (4 choices) or student-produced numeric answers. Reading and writing questions are multiple choice with a short passage containing one blank (____).
- Questions must be original; never copy College Board, Khan Academy or examveda.
- Technique cards are short, memorable shortcuts. Use existing ids where they fit; add a new card only for a real shortcut the list lacks. New card ids are lowercase-kebab-case and must not clash with existing ids. Card text may use $...$ math (KaTeX) and must write a literal dollar sign as \\$.

Existing technique cards:
${techniques.map((t) => `- ${t.id}: ${t.name}: ${t.oneLiner}`).join('\n')}

Example blueprints (format reference):
\`\`\`yaml
${example.trim()}
\`\`\`
\`\`\`yaml
${exampleRw.trim()}
\`\`\``;
	const user = `Write the blueprint for this skill.
Exam: ${tax.name}. Section: ${section.name}. Domain: ${domain.name} (${domain.blurb}).
Skill: ${skill.name} (id ${skill.id}).
Other skills in this domain (do not overlap with them): ${domain.skills.filter((k) => k.id !== skill.id).map((k) => k.name).join(', ')}.`;
	process.stdout.write(`  ${skill.id}… `);
	try {
		const d = await llm.call('critic', draftSchema, { system: sys, user, cacheSystem: true });
		// New technique cards: keep only valid, non-clashing ones that render.
		const added: Record<string, unknown>[] = [];
		for (const t of d.newTechniques) {
			const r = techniqueSchema.safeParse(t);
			if (!r.success || known.has(r.data.id)) continue;
			try {
				for (const f of [r.data.oneLiner, r.data.whenToUse, r.data.example]) renderRich(f);
			} catch {
				continue;
			}
			added.push(r.data);
			known.add(r.data.id);
		}
		const techIds = [...new Set(d.techniques)].filter((id) => known.has(id));
		if (!techIds.length) throw new Error('no usable technique ids');

		let abbr = d.skillAbbr.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'sk';
		const base = `${exam}-${SECTION_ABBR[section.id] ?? section.id}-${DOMAIN_ABBR[domain.id] ?? domain.id.slice(0, 3)}`;
		let prefix = `${base}-${abbr}`;
		for (let n = 2; usedPrefixes.has(prefix); n++) prefix = `${base}-${abbr}${n}`;
		usedPrefixes.add(prefix);

		const mix = MIX[section.id === 'math' ? 'math' : 'rw'];
		const bp = blueprintSchema.parse({
			exam,
			section: section.id,
			domain: domain.id,
			skill: skill.id,
			idPrefix: prefix,
			description: d.description,
			subskills: d.subskills,
			techniques: techIds,
			traps: d.traps,
			formats: mix.formats,
			difficulty: mix.difficulty,
			notes: d.notes
		});
		appendTechniques(exam, added);
		fs.writeFileSync(path.join(root, `${skill.id}.yaml`), `# Blueprint (auto-generated by pipeline/make-blueprints.ts).\n${stringify(bp, { lineWidth: 0 })}`);
		made++;
		console.log(`✔ ${prefix}${added.length ? `, +${added.length} technique card(s)` : ''}`);
	} catch (err) {
		console.log(`✖ ${describeError(err)}`);
	}
}
console.log(`Blueprints written: ${made}/${missing.length}. Cost $${llm.totalCost().toFixed(4)}.`);
