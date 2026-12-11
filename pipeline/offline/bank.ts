import type { RawFile } from '../../scripts/lib/compile.ts';
import {
	PUBLISHED_STATUSES, skillFileSchema, taxonomySchema, type SkillFile, type SourceItem, type SourceTechnique
} from '../../src/lib/content/schema.ts';
import { mathExercise, type Exercise } from './math.ts';
import { writingExercise } from './writing.ts';
import { advancedMath } from './advanced-math.ts';
import { expertMath } from './expert-math.ts';
import { expertVerbal } from './expert-verbal.ts';

export const questionsPerSkill = 20;
const choiceIds = ['A', 'B', 'C', 'D'] as const;

const techniques: SourceTechnique[] = [
	{
		id: 'local-check-number', name: 'Check the answer in the problem',
		oneLiner: 'Substitute your result into the original conditions.',
		whenToUse: 'After finding a number, especially when two choices are close.',
		example: 'For $3x+2=14$, check $x=4$: $3(4)+2=14$.'
	},
	{
		id: 'local-check-grammar', name: 'Test the sentence structure',
		oneLiner: 'Identify the rule, then read the full sentence with your choice in place.',
		whenToUse: 'When a blank changes grammar, punctuation, or agreement.',
		example: 'In “The box of books is heavy,” the subject is “box,” so use “is.”'
	},
	{
		id: 'local-check-evidence', name: 'Use the details you can verify',
		oneLiner: 'Locate the detail in the prompt that makes one choice fit.',
		whenToUse: 'When interpreting a word in context or evaluating a study design.',
		example: 'If only some light passes through, “translucent” fits better than “completely clear.”'
	}
];

function makeItem(skill: string, index: number, exercise: Exercise, band: 'local' | 'challenge' | 'expert' = 'local'): SourceItem {
	const { stem, answer, lesson, check } = exercise;
	const numeric = typeof answer === 'number';
	const advanced = band !== 'local';
	const grammar = !numeric && skill !== 'words-in-context' && skill !== 'study-design';
	const base = {
		id: `sat-${band}-${skill}-${String(index + 1).padStart(4, '0')}`,
		rev: 1,
		stem,
		difficulty: band === 'expert' ? 5 : advanced ? 4 : numeric ? (index % 3 === 0 ? 2 : 3) : 2,
		timeSec: advanced ? 95 : numeric ? 75 : 45,
		explanation: lesson,
		meta: { author: 'Brainhack', status: 'template-verified' as const, reviewedBy: null },
		shortcut: {
			technique: numeric ? 'local-check-number' : grammar ? 'local-check-grammar' : 'local-check-evidence',
			trick: lesson,
			steps: [numeric ? 'Check your result against the conditions in the question.'
				: grammar ? 'Read the complete sentence with your choice in place.' : 'Point to the detail that supports your choice.'],
			trap: numeric ? 'An intermediate result may solve a different part of the question.'
				: grammar ? 'A choice that sounds right in isolation can break the full sentence.'
					: 'A familiar choice can be wrong if the prompt gives different evidence.'
		}
	};
	if (numeric && check && (advanced || index % 3 === 2)) {
		return { ...base, format: 'grid', answer: { value: String(answer), accept: [String(answer)] }, verify: { fn: check } };
	}
	const options: (number | string)[] = numeric ? [answer - 1, answer + 1, answer + 2] : [...(exercise.options ?? [])];
	if (options.length !== 3 || new Set([...options, answer]).size !== 4) {
		throw new Error(`${base.id}: expected three distinct distractors`);
	}
	const correctIndex = (advanced ? index + skill.length : index) % choiceIds.length;
	options.splice(correctIndex, 0, answer);
	const [a, b, c, d] = options;
	return {
		...base, format: 'mcq', answer: choiceIds[correctIndex]!,
		choices: choiceIds.map((id, position) => ({ id, text: String(options[position]) })),
		...(check ? { verify: { fn: check, values: { A: a, B: b, C: c, D: d } } } : {})
	};
}

export function offlineBank(taxonomies: RawFile[], sources: RawFile[]) {
	const authored = new Map<string, number>();
	const knownStems = new Set<string>();
	for (const source of sources) {
		const parsed = skillFileSchema.safeParse(source.data);
		if (!parsed.success) continue;
		const { exam, skill, items } = parsed.data;
		const key = `${exam}/${skill}`;
		for (const item of items) {
			if (PUBLISHED_STATUSES.includes(item.meta.status)) authored.set(key, (authored.get(key) ?? 0) + 1);
			if ('stem' in item) knownStems.add(`${key}/${item.stem.trim().toLowerCase()}`);
		}
	}
	const skills: { path: string; data: SkillFile }[] = [];
	const skipped = new Map<string, number>();
	for (const file of taxonomies) {
		const parsed = taxonomySchema.safeParse(file.data);
		if (!parsed.success || parsed.data.exam !== 'sat') continue;
		for (const section of parsed.data.sections) {
			for (const domain of section.domains) {
				for (const skill of domain.skills) {
					const key = `sat/${skill.id}`;
					const required = questionsPerSkill - (authored.get(key) ?? 0);
					const items: SourceItem[] = [];
					for (let index = 0; index < 100 && items.length < required; index++) {
						const exercise = mathExercise(skill.id, index) ?? writingExercise(skill.id, index);
						if (!exercise) throw new Error(`No offline question template for ${key}`);
						const stem = `${key}/${exercise.stem.trim().toLowerCase()}`;
						if (knownStems.has(stem)) {
							skipped.set(skill.id, (skipped.get(skill.id) ?? 0) + 1);
							continue;
						}
						items.push(makeItem(skill.id, index, exercise));
						knownStems.add(stem);
					}
					if (items.length < required) throw new Error(`Insufficient distinct offline questions for ${key}`);
					const challenge = advancedMath[skill.id];
					const math = expertMath[skill.id];
					const expert = math ? [math] : expertVerbal[skill.id] ?? [];
					const extras = { challenge: challenge ? [challenge] : [], expert } as const;
					for (const band of ['challenge', 'expert'] as const) {
						for (const [index, exercise] of extras[band].entries()) {
							const stem = `${key}/${exercise.stem.trim().toLowerCase()}`;
							if (knownStems.has(stem)) skipped.set(skill.id, (skipped.get(skill.id) ?? 0) + 1);
							else {
								items.push(makeItem(skill.id, index, exercise, band));
								knownStems.add(stem);
							}
						}
					}
					if (items.length) skills.push({
						path: `pipeline/offline/${section.id}/${skill.id}.yaml`,
						data: { exam: 'sat', section: section.id, domain: domain.id, skill: skill.id, items }
					});
				}
			}
		}
	}
	return { skills, skipped, techniques: skills.length ? [{ path: 'pipeline/offline/techniques.yaml', data: techniques }] : [] };
}
