export const modes = {
	'cat-quant': {
		title: 'CAT Quant',
		description: 'Timed practice in arithmetic, algebra, geometry, and number sense.',
		icon: 'bolt',
		exam: 'cat'
	},
	'ielts-reading': {
		title: 'IELTS Reading',
		description: 'Read short original texts and practise finding details and meaning in context.',
		icon: 'cards',
		exam: 'ielts'
	},
	'ielts-grammar': {
		title: 'IELTS Grammar',
		description: 'Practise verb forms, agreement, clauses, and sentence structure in short language drills.',
		icon: 'check',
		exam: 'ielts'
	},
	'ielts-vocabulary': {
		title: 'IELTS Vocabulary',
		description: 'Choose precise meanings for academic words using the context around them.',
		icon: 'cards',
		exam: 'ielts'
	},
	'sat-reading': {
		title: 'SAT Reading & Writing',
		description: 'Practise reading evidence in passages, tables, and charts, plus transitions and writing from notes.',
		icon: 'target',
		exam: 'sat'
	}
} as const;

export type PracticeMode = keyof typeof modes;

export function isPracticeMode(value: string): value is PracticeMode {
	return Object.hasOwn(modes, value);
}
