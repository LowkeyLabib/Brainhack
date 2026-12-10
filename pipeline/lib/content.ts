// Read the content tree the same way scripts/build-content.ts does.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import type { RawFile } from '../../scripts/lib/compile.ts';
import { CONTENT_DIR, ROOT } from './config.ts';

function listYaml(dir: string): string[] {
	if (!fs.existsSync(dir)) return [];
	const out: string[] = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, entry.name);
		if (entry.isDirectory()) out.push(...listYaml(p));
		else if (/\.ya?ml$/.test(entry.name)) out.push(p);
	}
	return out.sort();
}

const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, '/');
const read = (p: string): RawFile => ({ path: rel(p), data: parse(fs.readFileSync(p, 'utf8')) });

export interface ContentTree {
	taxonomies: RawFile[];
	techniques: RawFile[];
	skills: RawFile[];
}

export function loadContent(): ContentTree {
	const all = listYaml(CONTENT_DIR);
	const under = (sub: string) => (p: string) =>
		path.relative(path.join(CONTENT_DIR, sub), p).split(path.sep)[0] !== '..';
	const tax = all.filter(under('taxonomy'));
	const tech = all.filter(under('techniques'));
	const skills = all.filter((p) => !tax.includes(p) && !tech.includes(p));
	return { taxonomies: tax.map(read), techniques: tech.map(read), skills: skills.map(read) };
}

export interface ExistingItem {
	id: string;
	skill: string;
	section: string;
	format: string;
	text: string; // passage + stem, for duplicate checks
	raw: Record<string, unknown>;
}

export function existingItems(tree: ContentTree): ExistingItem[] {
	const out: ExistingItem[] = [];
	for (const f of tree.skills) {
		const d = f.data as { skill?: string; section?: string; items?: Record<string, unknown>[] } | null;
		for (const it of d?.items ?? []) {
			out.push({
				id: String(it.id),
				skill: String(d?.skill),
				section: String(d?.section),
				format: String(it.format),
				text: `${it.passage ?? ''} ${it.stem ?? it.prompt ?? ''}`,
				raw: it
			});
		}
	}
	return out;
}

export interface TechniqueRef {
	id: string;
	name: string;
	oneLiner: string;
}

export function techniqueList(tree: ContentTree): TechniqueRef[] {
	return tree.techniques.flatMap((f) =>
		Array.isArray(f.data) ? (f.data as TechniqueRef[]).map((t) => ({ id: t.id, name: t.name, oneLiner: t.oneLiner })) : []
	);
}

export function skillFilePath(exam: string, section: string, skill: string): string {
	return path.join(CONTENT_DIR, exam, section, `${skill}.yaml`);
}
