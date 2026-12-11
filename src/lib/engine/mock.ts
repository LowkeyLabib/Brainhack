import type { QuestionItem } from '#lib/content/types.ts';
import { seededRng, shuffle } from './select.ts';

export const mockSections = {
	math: { title: 'Math', questions: 22, minutes: 35 },
	rw: { title: 'Reading & Writing', questions: 27, minutes: 32 }
} as const;
export type MockSection = keyof typeof mockSections;
export type ModuleBand = 'standard' | 'foundation' | 'advanced';

export function nextBand(correct: number, total: number): ModuleBand {
	return total > 0 && correct / total >= 2 / 3 ? 'advanced' : 'foundation';
}

export function mockModule(
	pool: readonly QuestionItem[], count: number, band: ModuleBand, seed: number,
	excluded: ReadonlySet<string> = new Set()
): QuestionItem[] {
	const rng = seededRng(seed);
	const target = band === 'foundation' ? 2 : band === 'advanced' ? 5 : 3;
	const groups = new Map<string, QuestionItem[]>();
	for (const item of shuffle(pool, rng)) {
		if (excluded.has(item.id)) continue;
		const group = groups.get(item.world) ?? [];
		group.push(item);
		groups.set(item.world, group);
	}
	const ordered = shuffle([...groups.values()], rng);
	for (const group of ordered) group.sort((a, b) => Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target));

	const picked: QuestionItem[] = [];
	const used = new Set(excluded);
	for (let i = 0; picked.length < count && ordered.some(group => i < group.length); i++) {
		for (const group of ordered) {
			if (picked.length === count) break;
			const item = group[i];
			if (!item || used.has(item.id)) continue;
			used.add(item.id);
			picked.push(item);
		}
	}
	return picked.sort((a, b) => a.difficulty - b.difficulty);
}
