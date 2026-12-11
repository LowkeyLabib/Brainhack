import { allWorlds, loadAllQuestions } from '#lib/content/load.ts';
import type { QuestionItem } from '#lib/content/types.ts';

export function catQuestions(pool: readonly QuestionItem[], hidden: readonly string[] = []): QuestionItem[] {
	const math = new Set(allWorlds().filter(world => world.exam === 'sat' && world.section === 'math').map(world => world.id));
	const skip = new Set(hidden);
	return pool.filter(item => math.has(item.world) && !skip.has(item.id))
		.map(item => ({ ...item, id: 'cat-' + item.id, exam: 'cat' }));
}

let loaded: Promise<QuestionItem[]> | undefined;

export function loadReviewQuestions(): Promise<QuestionItem[]> {
	loaded ??= Promise.all([loadAllQuestions(), import('./reading.ts')]).then(
		([questions, reading]) => [
			...questions, ...catQuestions(questions),
			...reading.readingQuestions('sat'), ...reading.readingQuestions('ielts')
		],
		(error) => {
			loaded = undefined;
			throw error;
		}
	);
	return loaded;
}
