// Access to compiled content. The catalog is small and bundled; each world's questions
// are a separate chunk loaded on demand.
import catalogJson from '#lib/generated/catalog.json';
import type { Catalog, QuestionItem, WorldData, WorldInfo } from './types.ts';

export const catalog = catalogJson as Pick<Catalog, 'builtAt' | 'exams'>;

const worldModules = import.meta.glob<{ default: WorldData }>('../generated/worlds/*.json');

export function allWorlds(): WorldInfo[] {
	return catalog.exams.flatMap((e) => e.worlds);
}

export function findWorld(id: string): WorldInfo | undefined {
	return allWorlds().find((w) => w.id === id);
}

export async function loadWorld(id: string): Promise<WorldData> {
	const mod = worldModules[`../generated/worlds/${id}.json`];
	if (!mod) return { world: id, items: [] };
	return (await mod()).default;
}

export function isQuestion(item: WorldData['items'][number]): item is QuestionItem {
	return item.format === 'mcq' || item.format === 'grid';
}

let allQuestions: Promise<QuestionItem[]> | undefined;

/** Every playable question across all worlds (for review and the Daily Brainhack). Loaded once. */
export function loadAllQuestions(): Promise<QuestionItem[]> {
	allQuestions ??= Promise.all(allWorlds().filter((w) => w.itemCount > 0).map((w) => loadWorld(w.id))).then(
		(worlds) => worlds.flatMap((w) => w.items.filter(isQuestion)),
		(err) => {
			allQuestions = undefined;
			throw err;
		}
	);
	return allQuestions;
}

/** Display name of a skill inside a world. */
export function skillName(world: string, skill: string): string {
	return findWorld(world)?.skills.find((s) => s.id === skill)?.name ?? skill;
}
