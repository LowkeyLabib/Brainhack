import type { QuestionItem } from '#lib/content/types.ts';
import type { DifficultyFor } from './calibration.ts';
import { seededRng, shuffle } from './select.ts';

export const mockSections = {
	math: { title: 'Math', questions: 22, minutes: 35 },
	rw: { title: 'Reading & Writing', questions: 27, minutes: 32 }
} as const;
export type MockSection = keyof typeof mockSections;
export type ModuleBand = 'standard' | 'foundation' | 'advanced';

const moduleCoverage: Record<MockSection, Record<string, number>> = {
	math: { 'sat-algebra': 8, 'sat-advanced-math': 8, 'sat-problem-solving-data': 3, 'sat-geometry-trig': 3 },
	rw: { information: 7, craft: 8, expression: 5, 'sat-conventions': 7 }
};

export function mockDomain(item: QuestionItem, section: MockSection): string {
	if (section === 'math' || item.world === 'sat-conventions') return item.world;
	switch (item.skill) {
		case 'information-and-ideas':
		case 'central-ideas':
		case 'evidence-reasoning':
		case 'inferences': return 'information';
		case 'transitions':
		case 'rhetorical-revision':
		case 'rhetorical-synthesis': return 'expression';
		default: return 'craft';
	}
}

export function nextBand(correct: number, total: number): ModuleBand {
	return total > 0 && correct / total >= 2 / 3 ? 'advanced' : 'foundation';
}

export function mockModule(
	pool: readonly QuestionItem[], count: number, band: ModuleBand, seed: number,
	excluded: ReadonlySet<string> = new Set(), section?: MockSection, difficultyFor: DifficultyFor = item => item.difficulty
): QuestionItem[] {
	const rng = seededRng(seed);
	const target = band === 'foundation' ? 2 : band === 'advanced' ? 5 : 3;
	const groups = new Map<string, QuestionItem[]>();
	for (const item of shuffle(pool, rng)) {
		if (excluded.has(item.id)) continue;
		const domain = section ? mockDomain(item, section) : item.world;
		const group = groups.get(domain) ?? [];
		group.push(item);
		groups.set(domain, group);
	}
	const ordered = shuffle([...groups.values()], rng);
	for (const group of ordered) group.sort((a, b) => Math.abs(difficultyFor(a) - target) - Math.abs(difficultyFor(b) - target));

	const picked: QuestionItem[] = [];
	const used = new Set(excluded);
	if (section && count === mockSections[section].questions) {
		for (const [domain, quota] of Object.entries(moduleCoverage[section])) {
			for (const item of (groups.get(domain) ?? []).slice(0, quota)) {
				if (used.has(item.id)) continue;
				used.add(item.id);
				picked.push(item);
			}
		}
	}
	for (let i = 0; picked.length < count && ordered.some(group => i < group.length); i++) {
		for (const group of ordered) {
			if (picked.length === count) break;
			const item = group[i];
			if (!item || used.has(item.id)) continue;
			used.add(item.id);
			picked.push(item);
		}
	}
	return picked.sort((a, b) => difficultyFor(a) - difficultyFor(b));
}
