import type { QuestionItem } from '#lib/content/types.ts';
import { isGridCorrect } from '#lib/engine/answer.ts';
import type { GradeAttempt } from './leaderboard.ts';

export type BankItem = Pick<QuestionItem, 'id' | 'rev' | 'format' | 'answer' | 'difficulty'>;

export function gradeFromBank(items: readonly BankItem[]): GradeAttempt {
	const byId = new Map(items.map(item => [item.id, item]));
	return (id, revision, answer) => {
		const item = byId.get(id) ?? (id.startsWith('cat-') ? byId.get(id.slice(4)) : undefined);
		if (!item || item.rev !== revision) return;
		const correct = item.format === 'mcq'
			? answer === item.answer
			: typeof item.answer !== 'string' && isGridCorrect(answer, item.answer);
		return { id: item.id, correct, difficulty: item.difficulty };
	};
}
