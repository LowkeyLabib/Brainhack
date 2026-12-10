// Access to compiled content. The catalog is small and bundled; each world's questions
// are a separate chunk loaded on demand.
import catalogJson from '#lib/generated/catalog.json';
import type { Catalog, QuestionItem, WorldData, WorldInfo } from './types.ts';

export const catalog = catalogJson as unknown as Catalog;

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
