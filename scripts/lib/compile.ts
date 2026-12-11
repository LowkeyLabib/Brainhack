// Validates parsed content and compiles it to the shapes in src/lib/content/types.ts.
// Pure apart from running `verify` predicates in a node:vm sandbox.
import vm from 'node:vm';
import {
	PUBLISHED_STATUSES,
	skillFileSchema,
	taxonomySchema,
	techniqueSchema,
	type SkillFile,
	type SourceItem,
	type Taxonomy
} from '../../src/lib/content/schema.ts';
import type {
	Catalog,
	ExamInfo,
	PlayItem,
	ShortcutPlay,
	Technique,
	WorldData,
	WorldInfo
} from '../../src/lib/content/types.ts';
import { parseNumeric } from '../../src/lib/engine/answer.ts';
import { renderRich } from './render.ts';

export interface RawFile {
	path: string;
	data: unknown;
}

export interface CompileInput {
	taxonomies: RawFile[];
	techniques: RawFile[];
	skills: RawFile[];
	includeDrafts?: boolean;
}

export interface CompileResult {
	catalog: Catalog;
	worlds: WorldData[];
	errors: string[];
	warnings: string[];
	stats: { published: number; skipped: number; byWorld: Record<string, number> };
}

function zodErrors(path: string, err: { issues: { path: PropertyKey[]; message: string }[] }): string[] {
	return err.issues.map((i) => `${path}: ${i.path.map(String).join('.') || '(root)'}: ${i.message}`);
}

function runPredicate(src: string, values: unknown[]): boolean[] {
	const approx = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b));
	// The limit includes wall-clock time spent descheduled during parallel checks.
	return vm.runInNewContext(`
		const fn = (${src});
		if (typeof fn !== 'function') throw new Error('verify.fn is not a function');
		const results = [];
		for (let i = 0; i < values.length; i++) results.push(fn(values[i]) === true);
		results;
	`, { approx, values }, { timeout: 2000 });
}

function checkItem(item: SourceItem, where: string, techniqueIds: Set<string>): string[] {
	const errs: string[] = [];
	const e = (msg: string) => errs.push(`${where} ${item.id}: ${msg}`);

	if ('shortcut' in item && !techniqueIds.has(item.shortcut.technique)) {
		e(`unknown technique "${item.shortcut.technique}"`);
	}

	if (item.format === 'mcq') {
		const ids = item.choices.map((c) => c.id).join('');
		if (ids !== 'ABCD') e(`choices must be A,B,C,D in order (got ${ids})`);
		const texts = item.choices.map((c) => c.text.replace(/\s+/g, ''));
		if (new Set(texts).size !== texts.length) e('duplicate choice text');
		const trap = item.shortcut.trapChoice;
		if (trap && trap === item.answer) e('trapChoice must be a wrong choice');
		if (item.distractors?.[item.answer]) e('distractors must not describe the correct answer');
		if (item.verify) {
			const values = item.verify.values;
			if (!values || Object.keys(values).length !== 4) e('verify.values needs a value for each of A–D');
			else try {
				const checks = runPredicate(item.verify.fn, item.choices.map(c => values[c.id]));
				for (const [index, c] of item.choices.entries()) {
					if (c.id === item.answer && !checks[index]) e(`verify: predicate is false for the answer ${c.id}`);
					if (c.id !== item.answer && checks[index]) e(`verify: predicate is also true for distractor ${c.id}`);
				}
			} catch (err) {
				e(`verify threw: ${(err as Error).message}`);
			}
		}
	}

	if (item.format === 'grid') {
		const target = parseNumeric(item.answer.value);
		for (const a of item.answer.accept) {
			const n = parseNumeric(a);
			if (target !== null && n !== null && Math.abs(n - target) > 1e-6 * Math.max(1, Math.abs(target))) {
				e(`accept "${a}" is not equal to value "${item.answer.value}"`);
			}
		}
		if (item.verify) try {
			const checks = runPredicate(item.verify.fn, item.answer.accept.map(a => parseNumeric(a) ?? a));
			for (const [index, a] of item.answer.accept.entries()) {
				if (!checks[index]) e(`verify: predicate is false for accept "${a}"`);
			}
		} catch (err) {
			e(`verify threw: ${(err as Error).message}`);
		}
	}

	if (item.format === 'spot-error') {
		if (item.errorIndex >= item.segments.length) e('errorIndex out of range');
		if (!item.options.includes(item.fix)) e('options must include fix');
	}

	if (item.format === 'match') {
		const terms = item.pairs.map((p) => p.term.toLowerCase());
		if (new Set(terms).size !== terms.length) e('duplicate match terms');
	}

	return errs;
}

function compileShortcut(s: {
	technique: string;
	trick: string;
	steps: string[];
	trap: string;
	trapChoice?: 'A' | 'B' | 'C' | 'D';
}): ShortcutPlay {
	return {
		technique: s.technique,
		trickHtml: renderRich(s.trick),
		stepsHtml: s.steps.map((x) => renderRich(x)),
		trapHtml: renderRich(s.trap),
		...(s.trapChoice ? { trapChoice: s.trapChoice } : {})
	};
}

function compileItem(item: SourceItem, file: SkillFile, world: string): PlayItem {
	const verified: PlayItem['verified'] = item.meta.status === 'template-verified' ? 'template'
		: item.meta.status === 'human-verified' ? 'human' : 'ai';
	const base = {
		id: item.id,
		rev: item.rev,
		exam: file.exam,
		world,
		skill: file.skill,
		difficulty: item.difficulty,
		timeSec: item.timeSec,
		explanationHtml: renderRich(item.explanation, { block: true }),
		verified
	};
	switch (item.format) {
		case 'mcq':
			return {
				...base,
				format: 'mcq',
				...(item.passage ? { passageHtml: renderRich(item.passage, { block: true }) } : {}),
				stemHtml: renderRich(item.stem, { block: true }),
				choices: item.choices.map((c) => ({ id: c.id, html: renderRich(c.text) })),
				answer: item.answer,
				shortcut: compileShortcut(item.shortcut)
			};
		case 'grid':
			return {
				...base,
				format: 'grid',
				...(item.passage ? { passageHtml: renderRich(item.passage, { block: true }) } : {}),
				stemHtml: renderRich(item.stem, { block: true }),
				answer: item.answer,
				shortcut: compileShortcut(item.shortcut)
			};
		case 'match':
			return { ...base, format: 'match', promptHtml: renderRich(item.prompt), pairs: item.pairs };
		case 'spot-error':
			return {
				...base,
				format: 'spot-error',
				segments: item.segments,
				errorIndex: item.errorIndex,
				fix: item.fix,
				options: item.options,
				rule: item.rule,
				shortcut: compileShortcut(item.shortcut)
			};
	}
}

export function compileContent(input: CompileInput): CompileResult {
	const errors: string[] = [];
	const warnings: string[] = [];
	const stats = { published: 0, skipped: 0, byWorld: {} as Record<string, number> };

	// Taxonomies
	const taxonomies: Taxonomy[] = [];
	for (const f of input.taxonomies) {
		const r = taxonomySchema.safeParse(f.data);
		if (r.success) taxonomies.push(r.data);
		else errors.push(...zodErrors(f.path, r.error));
	}

	// Techniques (each file holds a list)
	const techniques: Record<string, Technique> = {};
	for (const f of input.techniques) {
		const list = Array.isArray(f.data) ? f.data : [];
		if (!Array.isArray(f.data)) errors.push(`${f.path}: expected a list of techniques`);
		for (const raw of list) {
			const r = techniqueSchema.safeParse(raw);
			if (!r.success) {
				errors.push(...zodErrors(f.path, r.error));
				continue;
			}
			const t = r.data;
			if (techniques[t.id]) errors.push(`${f.path}: duplicate technique id ${t.id}`);
			try {
				techniques[t.id] = {
					id: t.id,
					name: t.name,
					oneLinerHtml: renderRich(t.oneLiner),
					whenToUseHtml: renderRich(t.whenToUse),
					exampleHtml: renderRich(t.example, { block: true })
				};
			} catch (err) {
				errors.push(`${f.path} ${t.id}: ${(err as Error).message}`);
			}
		}
	}
	const techniqueIds = new Set(Object.keys(techniques));

	// Index taxonomy
	const skillIndex = new Map<string, { exam: string; section: string; domain: string }>();
	for (const t of taxonomies) {
		for (const s of t.sections)
			for (const d of s.domains)
				for (const k of d.skills) skillIndex.set(`${t.exam}/${k.id}`, { exam: t.exam, section: s.id, domain: d.id });
	}

	// Skill files
	const seenIds = new Map<string, string>();
	const worldItems = new Map<string, PlayItem[]>();
	const skillCounts = new Map<string, number>();
	for (const f of input.skills) {
		const r = skillFileSchema.safeParse(f.data);
		if (!r.success) {
			errors.push(...zodErrors(f.path, r.error));
			continue;
		}
		const file = r.data;
		const loc = skillIndex.get(`${file.exam}/${file.skill}`);
		if (!loc) {
			errors.push(`${f.path}: skill "${file.skill}" is not in the ${file.exam} taxonomy`);
			continue;
		}
		if (loc.section !== file.section || loc.domain !== file.domain) {
			errors.push(`${f.path}: section/domain do not match taxonomy (${loc.section}/${loc.domain})`);
		}
		const fileBase = f.path.replace(/\\/g, '/').split('/').pop()!.replace(/\.ya?ml$/, '');
		if (fileBase !== file.skill) errors.push(`${f.path}: file name must be ${file.skill}.yaml`);

		const world = `${file.exam}-${file.domain}`;
		for (const item of file.items) {
			const prev = seenIds.get(item.id);
			if (prev) errors.push(`${f.path}: duplicate id ${item.id} (also in ${prev})`);
			seenIds.set(item.id, f.path);

			errors.push(...checkItem(item, f.path, techniqueIds));

			const publish =
				PUBLISHED_STATUSES.includes(item.meta.status) ||
				(input.includeDrafts && item.meta.status !== 'retired');
			if (!publish) {
				stats.skipped++;
				continue;
			}
			try {
				const compiled = compileItem(item, file, world);
				const list = worldItems.get(world) ?? [];
				list.push(compiled);
				worldItems.set(world, list);
				skillCounts.set(`${file.exam}/${file.skill}`, (skillCounts.get(`${file.exam}/${file.skill}`) ?? 0) + 1);
				stats.published++;
				stats.byWorld[world] = (stats.byWorld[world] ?? 0) + 1;
			} catch (err) {
				errors.push(`${f.path} ${item.id}: render failed: ${(err as Error).message}`);
			}
		}
	}

	// Catalog
	const exams: ExamInfo[] = taxonomies.map((t) => {
		const worlds: WorldInfo[] = [];
		for (const s of t.sections) {
			for (const d of s.domains) {
				const skills = d.skills.map((k) => ({
					id: k.id,
					name: k.name,
					itemCount: skillCounts.get(`${t.exam}/${k.id}`) ?? 0
				}));
				const itemCount = skills.reduce((n, k) => n + k.itemCount, 0);
				worlds.push({
					id: `${t.exam}-${d.id}`,
					exam: t.exam,
					section: s.id,
					sectionName: s.name,
					domain: d.id,
					name: d.name,
					blurb: d.blurb,
					secPerQuestion: s.secPerQuestion,
					skills,
					itemCount
				});
				for (const k of skills) {
					if (k.itemCount > 0 && k.itemCount < 8) {
						warnings.push(`${t.exam}/${k.id}: only ${k.itemCount} items (a round is 8; aim for ≥12 for twins)`);
					}
				}
			}
		}
		return { id: t.exam, name: t.name, disclaimer: t.disclaimer, worlds };
	});

	const catalog: Catalog = { builtAt: new Date().toISOString(), exams, techniques };
	const worlds: WorldData[] = [...worldItems.entries()].map(([world, items]) => ({ world, items }));
	return { catalog, worlds, errors, warnings, stats };
}
