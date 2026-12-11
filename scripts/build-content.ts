// Content build: YAML under /content -> validated, rendered JSON under src/lib/generated.
// Run with `npm run content` (also runs before dev/build/check).
// Set BH_INCLUDE_DRAFTS=1 to include draft/checked items locally.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { offlineBank } from '../pipeline/offline/bank.ts';
import { evidenceExercises, validateEvidenceBank } from '../src/lib/practice/evidence.ts';
import { compileContent, type RawFile } from './lib/compile.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content');
const outDir = path.join(root, 'src/lib/generated');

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

function read(files: string[]): RawFile[] {
	return files.map((p) => ({
		path: path.relative(root, p).replace(/\\/g, '/'),
		data: parse(fs.readFileSync(p, 'utf8'))
	}));
}

const all = listYaml(contentDir);
const isUnder = (sub: string) => (p: string) => path.relative(path.join(contentDir, sub), p).split(path.sep)[0] !== '..';
const taxonomyFiles = all.filter(isUnder('taxonomy'));
const techniqueFiles = all.filter(isUnder('techniques'));
const skillFiles = all.filter((p) => !taxonomyFiles.includes(p) && !techniqueFiles.includes(p));

let parsed: { taxonomies: RawFile[]; techniques: RawFile[]; skills: RawFile[] };
try {
	parsed = { taxonomies: read(taxonomyFiles), techniques: read(techniqueFiles), skills: read(skillFiles) };
} catch (err) {
	console.error(`✖ YAML parse error: ${(err as Error).message}`);
	process.exit(1);
}

const { values: args } = parseArgs({ options: {
	'report-offline': { type: 'boolean' }, all: { type: 'boolean' }, skill: { type: 'string' },
	count: { type: 'string' }, 'dry-run': { type: 'boolean' }
} });
const limit = args.count === undefined ? undefined : Number(args.count);
if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) {
	console.error('--count must be a positive integer.');
	process.exit(1);
}

try {
	validateEvidenceBank();
} catch (err) {
	console.error(`✖ ${(err as Error).message}`);
	process.exit(1);
}

const generated = offlineBank(parsed.taxonomies, parsed.skills);
const result = compileContent({
	...parsed,
	skills: [...parsed.skills, ...generated.skills],
	techniques: [...parsed.techniques, ...generated.techniques],
	includeDrafts: process.env.BH_INCLUDE_DRAFTS === '1'
});

for (const w of result.warnings) console.warn(`⚠ ${w}`);
if (result.errors.length) {
	for (const e of result.errors) console.error(`✖ ${e}`);
	console.error(`\nContent build failed with ${result.errors.length} error(s).`);
	process.exit(1);
}

if (args['report-offline'] || args.skill || args.all || args['dry-run'] || limit !== undefined) {
	const totals = new Map<string, number>();
	for (const world of result.worlds) {
		for (const item of world.items) {
			if (item.verified === 'template') totals.set(item.skill, (totals.get(item.skill) ?? 0) + 1);
		}
	}
	let generatedCount = 0;
	let rejectedCount = 0;
	let reportedCount = 0;
	for (const { data } of generated.skills) {
		if (args.skill && data.skill !== args.skill) continue;
		const accepted = totals.get(data.skill) ?? 0;
		const rejected = generated.skipped.get(data.skill) ?? 0;
		generatedCount += data.items.length + rejected;
		rejectedCount += rejected;
		reportedCount += accepted;
		console.log(`${data.skill}: ${accepted} validated, ${rejected} duplicate stems skipped`);
		if (limit !== undefined) for (const item of data.items.slice(0, limit)) {
			if ('stem' in item) console.log(`  ${item.id} ${item.stem}`);
		}
	}
	console.log(`${generatedCount} generated, ${reportedCount} ${args['dry-run'] ? 'validated' : 'published'}, ${rejectedCount} rejected, $0.00 API cost`);
	if (!args.skill) console.log(`${evidenceExercises.length} authored SAT evidence questions validated, 0 rejected, $0.00 API cost`);
}

if (args['dry-run']) process.exit(0);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'worlds'), { recursive: true });
const { techniques, ...catalog } = result.catalog;
fs.writeFileSync(path.join(outDir, 'catalog.json'), JSON.stringify(catalog));
fs.writeFileSync(path.join(outDir, 'techniques.json'), JSON.stringify(techniques));
for (const w of result.worlds) {
	fs.writeFileSync(path.join(outDir, 'worlds', `${w.world}.json`), JSON.stringify(w));
}

// Self-host KaTeX CSS + fonts (no third-party requests at runtime).
const katexDist = path.join(root, 'node_modules/katex/dist');
const katexOut = path.join(root, 'static/katex');
fs.mkdirSync(path.join(katexOut, 'fonts'), { recursive: true });
fs.copyFileSync(path.join(katexDist, 'katex.min.css'), path.join(katexOut, 'katex.min.css'));
for (const f of fs.readdirSync(path.join(katexDist, 'fonts'))) {
	if (f.endsWith('.woff2')) fs.copyFileSync(path.join(katexDist, 'fonts', f), path.join(katexOut, 'fonts', f));
}

const byWorld = Object.entries(result.stats.byWorld)
	.map(([w, n]) => `${w}: ${n}`)
	.join(', ');
console.log(
	`✔ Content built: ${result.stats.published} items published (${byWorld || 'none'}), ` +
		`${result.stats.skipped} unpublished, ${Object.keys(result.catalog.techniques).length} techniques.`
);
