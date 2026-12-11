import type { Exercise } from './math.ts';

const objects = [
	'lantern', 'poster', 'ticket', 'folder', 'notebook', 'helmet', 'violin', 'camera', 'model', 'sculpture',
	'bicycle', 'projector', 'map', 'banner', 'telescope', 'sled', 'drum', 'radio', 'suitcase', 'satchel'
] as const;
const people = [
	['librarian', 'librarians'], ['mechanic', 'mechanics'], ['technician', 'technicians'], ['guide', 'guides'],
	['scientist', 'scientists'], ['student', 'students'], ['coach', 'coaches'], ['runner', 'runners'],
	['curator', 'curators'], ['volunteer', 'volunteers'], ['player', 'players'], ['driver', 'drivers'],
	['artist', 'artists'], ['designer', 'designers'], ['planner', 'planners'], ['mentor', 'mentors'],
	['carpenter', 'carpenters'], ['teacher', 'teachers'], ['musician', 'musicians'], ['editor', 'editors']
] as const;
const lexicon = [
	['When the copies began to deteriorate, the paper turned brittle and the ink faded.', 'deteriorate', 'get worse', 'become heavier', 'grow together', 'start to move'],
	['Their reserve supply was ample, with far more screws than the repair required.', 'ample', 'more than sufficient', 'unexpectedly fragile', 'exactly one unit', 'hard to reach'],
	['The two witnesses gave divergent accounts: one described an empty room and the other a crowd.', 'divergent', 'different', 'brief', 'verified', 'far older'],
	['The organisation carried out the survey annually, every November without fail.', 'annually', 'once a year', 'every morning', 'as a surprise', 'on request'],
	['The floor coating was durable: it stood up to heavy use for years without breaking down.', 'durable', 'long-lasting', 'reflective', 'slippery', 'easy to peel'],
	['The board deferred the vote until its next meeting, when all members could attend.', 'deferred', 'postponed', 'advertised', 'cancelled permanently', 'approved'],
	['The volunteer devised a new sorting system that the library had never used before.', 'devised', 'invented', 'abandoned', 'ignored', 'documented from memory'],
	['The path was unobstructed, with no fallen branches or gates blocking the way.', 'unobstructed', 'clear', 'steep', 'crowded', 'unknown'],
	['The schedule was rigid: even a five-minute change required the director’s approval.', 'rigid', 'inflexible', 'hard to locate', 'short', 'outdated'],
	['The instruction manual was exhaustive, covering every setting and every possible error.', 'exhaustive', 'comprehensive', 'too small to read', 'irrelevant', 'handwritten'],
	['The two teams coordinated their arrivals so they would reach the entrance at the same time.', 'coordinated', 'arranged together', 'forgot', 'announced secretly', 'counted'],
	['The first test yielded inconclusive results, so the team could not tell which material had performed better.', 'inconclusive', 'unable to settle the question', 'consistent across all materials', 'stated in more detail', 'clearly wrong'],
	['The reed was porous: water passed through its tiny openings instead of pooling on top.', 'porous', 'full of small openings', 'sharply pointed', 'deeply coloured', 'completely dry'],
	['The guide gave a chronological account, beginning with the oldest event and ending with the most recent.', 'chronological', 'arranged in time order', 'presented in reverse alphabetical order', 'based on a prediction', 'restricted to one place'],
	['The flood abated overnight, leaving the water a metre lower by dawn.', 'abated', 'became less intense', 'switched direction', 'reached a new height', 'stayed unchanged'],
	['Carrying a lightweight substitute made the load more manageable on the walk uphill.', 'manageable', 'easier to handle', 'more costly', 'more visible', 'more likely to break'],
	['The committee reinstated the cancelled workshop and sent out a new registration form.', 'reinstated', 'restored', 'examined', 'moved overseas', 'completed early'],
	['The community group pooled its funds, combining the donations in one account.', 'pooled', 'combined', 'recorded separately', 'returned to donors', 'borrowed'],
	['The flexible strip was translucent; some light passed through, but shapes behind it remained blurred.', 'translucent', 'allowing some light through', 'blocking all light', 'giving off its own light', 'completely clear'],
	['Because the locks were identical, the replacement key fit each one without any adjustment.', 'identical', 'exactly alike', 'only partly similar', 'installed in order', 'recently replaced']
] as const;

export function writingExercise(skill: string, index: number): Exercise | undefined {
	const object = objects[index % objects.length]!;
	const [one, many] = people[index % people.length]!;
	const singular = index % 2 === 0;
	const day = 1 + Math.floor(index / objects.length);
	const name = index % 3 === 0 ? 'Maya' : index % 3 === 1 ? 'Ravi' : 'Samira';

	switch (skill) {
		case 'subject-verb-agreement':
			return {
				stem: `The ${singular ? one : many} near the rows of ${object}s ____ a separate checklist for each room on day ${day}.`,
				answer: singular ? 'has' : 'have',
				options: [singular ? 'have' : 'has', 'having', 'to have'],
				lesson: 'Match the verb to the subject. Ignore the nearby noun inside the prepositional phrase.'
			};
		case 'pronoun-agreement':
			return {
				stem: singular
					? `The ${object} stays in ____ assigned compartment whenever the room is closed.`
					: `The ${object}s stay in ____ assigned compartments whenever the room is closed.`,
				answer: singular ? 'its' : 'their',
				options: [singular ? 'their' : 'its', 'it’s', 'there'],
				lesson: 'Use the possessive form that agrees in number with the noun being described.'
			};
		case 'verb-tense-form':
			return {
				stem: `Last Wednesday, ${name} ____ the ${object} before the afternoon inspection.`,
				answer: 'checked',
				options: ['will check', 'will have checked', 'is checking'],
				lesson: 'Use past tense for an action already completed at a stated time in the past.'
			};
		case 'plurals-possessives':
			return {
				stem: singular
					? `The gloves belong to one ${one}. The ${one} placed the ____ gloves beside the ${object}.`
					: `The gloves belong to three ${many}. A staff member placed the ____ gloves beside the ${object}.`,
				answer: singular ? `${one}’s` : `${many}’`,
				options: [`${many}`, singular ? `${many}’` : `${one}’s`, `${many}’s`],
				lesson: 'An apostrophe goes before the s for a singular owner and after the s for a regular plural owner.'
			};
		case 'modifier-placement':
			return {
				stem: `Which choice correctly completes the sentence? While carefully carrying a ${object}, ____.`,
				answer: `${name} opened the gate with one hand`,
				options: ['the gate swung open in the wind', 'a sudden noise came from the hallway', 'the bell above the door rang'],
				lesson: 'Name the person performing the action immediately after the introductory modifier.'
			};
		case 'sentence-boundaries':
			return {
				stem: `Which punctuation completes the sentence? The ${object} was damaged ____ the repair team brought a replacement before the event.`,
				answer: ';',
				options: [',', '.', 'no punctuation'],
				lesson: 'Use a semicolon to join two complete thoughts. A period here would also require a capital letter.'
			};
		case 'semicolons-colons':
			return {
				stem: `Which punctuation completes the sentence? The ${one} carried three things to the workbench ____ a ${object}, a pen, and a cloth.`,
				answer: ':',
				options: [';', '.', 'no punctuation'],
				lesson: 'A colon can introduce a list after a complete sentence.'
			};
		case 'comma-usage':
			return {
				stem: `Which punctuation completes the sentence? When all the visitors had finished looking at the ${object} in the front room ____ the guide led them to the next exhibit.`,
				answer: ',',
				options: [';', ':', '.'],
				lesson: 'Follow a long introductory dependent clause with a comma before the main clause.'
			};
		case 'words-in-context': {
			const [sentence, word, answer, ...options] = lexicon[index % lexicon.length]!;
			return {
				stem: `${sentence} What does “${word}” most nearly mean in this sentence?`,
				answer, options,
				lesson: 'Check which meaning is supported by the details immediately around the word.'
			};
		}
	}
}
