import type { ChoiceId, McqPlay } from '#lib/content/types.ts';
import { evidenceExercises } from './evidence.ts';
import { expertReadingGroups, ieltsGrammarGroup, ieltsVocabularyGroup, satReadingGroups } from './exercises.ts';

const labels: ChoiceId[] = ['A', 'B', 'C', 'D'];
const studies = [
	['A school tracked seedlings in its courtyard', 'shaded plots', 'unshaded plots', 18, 11, 'seedlings'],
	['A city library studied checkouts over one week', 'the main branch', 'the north branch', 43, 58, 'checkouts'],
	['A repair café recorded completed jobs on two afternoons', 'Friday', 'Saturday', 22, 30, 'repairs'],
	['A community garden weighed tomatoes from two beds', 'the east bed', 'the west bed', 24, 19, 'kilograms'],
	['A harbour survey counted nests on two islands', 'the inner island', 'the outer island', 12, 17, 'nests'],
	['A workshop tested samples made with two kinds of glue', 'the first glue', 'the second glue', 38, 42, 'samples passed'],
	['A concert series compared Friday and Saturday ticket sales', 'Friday', 'Saturday', 67, 59, 'tickets'],
	['A team counted bees on two kinds of flowers', 'the lavender patch', 'the clover patch', 14, 28, 'visits'],
	['A language club recorded attendance at two meetings', 'the evening group', 'the afternoon group', 19, 12, 'attendees'],
	['A museum counted visitors who joined two guided activities', 'the drawing session', 'the sculpture session', 26, 33, 'participants'],
	['A ferry company counted bicycles loaded at two piers', 'the west pier', 'the south pier', 36, 31, 'bicycles'],
	['An orchestra compared attendance at two open rehearsals', 'the morning rehearsal', 'the evening rehearsal', 18, 25, 'listeners']
] as const;

const language = [
	['The room was spartan, furnished only with a chair and a bare wooden table.', 'spartan', 'plain and sparse', 'crowded', 'carefully hidden', 'unusually warm'],
	['The director asked for a concise memo so the team could grasp the decision in a few lines.', 'concise', 'brief and clear', 'unsigned', 'full of examples', 'sharply critical'],
	['The fabric remained pliable in the cold, so the designer could still bend it without cracking it.', 'pliable', 'easy to bend', 'difficult to dye', 'coated in wax', 'made of wool'],
	['Access to the trail was intermittent: some weeks it opened for two days, and other weeks it was closed throughout.', 'intermittent', 'on and off', 'permanent', 'poorly marked', 'widely advertised'],
	['The inspector found a minute leak, so small that it took hours for a single drop to appear.', 'minute', 'very small', 'recent', 'highly visible', 'very loud'],
	['The author offered a candid account of the failure and described mistakes the team had previously avoided discussing.', 'candid', 'open and honest', 'carefully shortened', 'entirely imaginary', 'lighthearted'],
	['The group wanted a viable plan, one that could actually be carried out with its budget and staff.', 'viable', 'practical', 'impressive to watch', 'expensive', 'officially announced'],
	['The borrowed book was intact: every page and both covers were still in place.', 'intact', 'whole and undamaged', 'difficult to read', 'out of date', 'highly valuable'],
	['The substitute material was readily available, so the team could obtain it without a long wait.', 'readily', 'easily', 'secretly', 'officially', 'unwillingly'],
	['The apprentice worked in tandem with a mechanic, each holding one end while they tightened the bolt together.', 'in tandem', 'together', 'in a hurry', 'from a distance', 'without discussion'],
	['City officials made a provisional timetable and said they would change it after the trial week.', 'provisional', 'temporary', 'unchangeable', 'public', 'unusually detailed'],
	['The new shelf was flush with the counter, leaving neither a raised lip nor a gap between them.', 'flush', 'level and aligned', 'slightly rounded', 'painted red', 'firmly bolted']
] as const;

const transitions = [
	['The original bridge was wide enough for cars.', 'The new crossing, ___, was built only for people walking or cycling.', 'by contrast', 'therefore', 'for instance', 'likewise'],
	['The printer ran out of ink just before the meeting.', '___, Ana sent the report as a digital file.', 'Therefore', 'Similarly', 'By contrast', 'In the meantime'],
	['Many neighbourhood businesses reuse packaging.', '___, the bakery returns its flour sacks to its supplier.', 'For example', 'Nevertheless', 'In conclusion', 'Instead'],
	['The first archive made its maps searchable by street name.', '___, the second archive added a search by address.', 'Likewise', 'However', 'Consequently', 'For example'],
	['The forecast predicted heavy rain.', '___, the crowd stayed until the last song.', 'Nevertheless', 'Consequently', 'For example', 'In addition'],
	['The room needed better lighting for the exhibition.', '___, the team installed two new lamps.', 'As a result', 'On the other hand', 'For instance', 'Similarly'],
	['The workshop used materials collected nearby.', '___, its shelves were made from boards salvaged from a neighbouring building.', 'For instance', 'Despite this', 'In summary', 'Alternatively'],
	['The east entrance had wide doors and a shallow ramp.', '___, the west entrance offered step-free access.', 'Similarly', 'Instead', 'As a result', 'In contrast'],
	['The first model had an electric motor.', 'The prototype, ___, relied on compressed air.', 'by contrast', 'as a result', 'for example', 'similarly'],
	['One of the two batteries was faulty.', '___, the technician replaced it before the next test.', 'Consequently', 'Nevertheless', 'In comparison', 'For instance'],
	['Bees can visit flowers with very different shapes.', '___, they visit both flat daisy heads and deep foxglove bells.', 'For example', 'As a result', 'Instead', 'Even so'],
	['The train stopped for nearly an hour.', '___, Gita arrived before the doors closed.', 'Even so', 'Therefore', 'For example', 'Likewise']
] as const;

function escape(value: string) {
	return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function question(
	exam: 'sat' | 'ielts', skill: string, index: number, stem: string, passage: string,
	correct: string, distractors: readonly string[], technique: string, explanation: string, difficulty = 2 + index % 3
): McqPlay {
	const position = index % labels.length;
	const options = distractors.slice();
	options.splice(position, 0, correct);
	if (new Set(options.map((value) => value.trim().toLowerCase())).size !== labels.length) {
		throw new Error(`Practice item ${skill}-${index} has duplicate answers`);
	}
	return {
		id: `${exam}-reading-${skill}-${index + 1}`,
		rev: 1, exam, world: `${exam}-reading-practice`, skill, difficulty, timeSec: 72,
		verified: 'practice', format: 'mcq', stemHtml: escape(stem),
		passageHtml: passage.split('\n').map(paragraph => `<p>${escape(paragraph)}</p>`).join(''),
		choices: options.map((value, i) => ({ id: labels[i]!, html: escape(value) })),
		answer: labels[position]!,
		explanationHtml: escape(explanation),
		shortcut: {
			technique, trickHtml: escape(explanation), stepsHtml: [],
			trapHtml: 'Choose the option that fits the evidence in the text.'
		}
	};
}

function expand(exam: 'sat' | 'ielts', group: (typeof satReadingGroups)[number]) {
	return group.exercises.map(([passage, correct, distractors, explanation], index) =>
		question(exam, group.skill, index, group.stem, passage, correct, distractors, group.technique, explanation, group.difficulty));
}

function expandEvidence(): McqPlay[] {
	return evidenceExercises.map((exercise, index) => {
		const { id, stem, passage, explanation, difficulty, figure } = exercise;
		const [correct, ...distractors] = figure ? exercise.choices.map(([text]) => text) : exercise.choices;
		return {
			...question('sat', 'evidence-reasoning', index, stem, passage, correct!, distractors,
				'anchor-the-claim', explanation, difficulty),
			id: `sat-reading-evidence-${id}`,
			figure
		};
	});
}

export function readingQuestions(exam: 'sat' | 'ielts'): McqPlay[] {
	const evidence = studies.map(([context, a, b, x, y, metric], index) => {
		const [winner, other] = x > y ? [a, b] : [b, a];
		return question(exam, 'information-and-ideas', index, 'Which conclusion does the text support?',
			`${context}. The results were ${x} for ${a} and ${y} for ${b} (measured in ${metric}).`,
			`The total for ${winner} was higher.`,
			[`The total for ${other} was higher.`, 'The totals were equal.', 'The text gives a result for only one group.'],
			'compare-reported-values', `Compare the two reported values. ${Math.max(x, y)} is greater than ${Math.min(x, y)}.`);
	});
	const vocabulary = language.map(([passage, word, correct, ...distractors], index) =>
		question(exam, 'craft-and-structure', index, `What does “${word}” mean in this context?`, passage, correct,
			distractors, 'use-context-clues', 'Use the details in the sentence to work out the meaning in this context.'));
	if (exam === 'ielts') return [...evidence, ...vocabulary];
	return [...evidence, ...vocabulary, ...transitions.map(([first, next, correct, ...distractors], index) =>
		question(exam, 'transitions', index, 'Which transition best completes the text?', `${first} ${next}`, correct, distractors,
			'name-the-link', 'Read both statements and choose the transition that expresses their relationship.')),
		...[...satReadingGroups, ...expertReadingGroups].flatMap(group => expand('sat', group)), ...expandEvidence()];
}

export function ieltsGrammarQuestions() {
	return expand('ielts', ieltsGrammarGroup);
}

export function ieltsVocabularyQuestions() {
	return [...readingQuestions('ielts').filter(item => item.skill === 'craft-and-structure'),
		...expand('ielts', ieltsVocabularyGroup)];
}

export function allReadingQuestions() {
	return [...readingQuestions('sat'), ...readingQuestions('ielts'), ...ieltsGrammarQuestions(),
		...expand('ielts', ieltsVocabularyGroup)];
}
