import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs';
import { startOfDayPlus } from './dates.ts';
import { isDue, recordReview, type ItemState } from './review.ts';

export type SavedSchedule = Omit<Card, 'due' | 'last_review'> & { last_review?: number };
const scheduler = fsrs({ enable_fuzz: false, enable_short_term: false, request_retention: 0.9 });
const fields = ['stability', 'difficulty', 'scheduled_days', 'learning_steps', 'reps', 'lapses', 'state'] as const;

function restoreCard(state: ItemState | undefined, now: number): Card {
	const schedule = state?.schedule;
	if (!schedule || !fields.every((field) => Number.isFinite(schedule[field]) && schedule[field] >= 0)
		|| schedule.state > 3 || !Number.isFinite(schedule.last_review)) return createEmptyCard(now);
	return { ...schedule, due: new Date(state?.due ?? now), last_review: new Date(schedule.last_review!) };
}

/** Keep the existing queue and progress while scheduling eligible attempts with FSRS. */
export function recordScheduledReview(prior: ItemState | undefined, rev: number, correct: boolean, now: number): ItemState {
	const same = prior?.rev === rev ? prior : undefined;
	const base = recordReview(same, rev, correct, now);
	if (correct && !isDue(same, now)) return base;

	const { card } = scheduler.next(restoreCard(same, now), now, correct ? Rating.Good : Rating.Again);
	const { due, last_review, ...fields } = card;
	return {
		...base,
		box: Math.max(1, base.box || same?.box || 1),
		due: Math.max(due.getTime(), startOfDayPlus(now, 1)),
		schedule: { ...fields, last_review: last_review?.getTime() }
	};
}
