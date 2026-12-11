import type { Exercise } from './math.ts';

function choice(stem: string, answer: string, options: readonly [string, string, string], lesson: string): Exercise {
	return { stem, answer, options, lesson };
}

export const expertVerbal: Partial<Record<string, readonly Exercise[]>> = {
	'subject-verb-agreement': [choice(
		'The only one of the proposed transit routes that ____ both neighborhoods also requires a second bridge.',
		'serves', ['serve', 'are serving', 'have served'],
		'The relative clause describes the only one, so its subject is singular even though routes is plural.'
	)],
	'pronoun-agreement': [choice(
		'Of the three sculptures, the committee chose the newest, keeping ____ base wrapped until the opening.',
		'its', ['their', 'it’s', 'them'],
		'The base belongs to the one sculpture the committee chose. Its is the singular possessive.'
	)],
	'verb-tense-form': [choice(
		'By the time the archive staff began cataloging the letters in 1982, the publisher ____ dozens of them in a collection that went out of print in 1979.',
		'had already reproduced', ['will already reproduce', 'is already reproducing', 'has already reproduce'],
		'The past perfect places the publishing before the later past event of cataloging.'
	)],
	'plurals-possessives': [choice(
		'The essays were written by two historians, each working independently. The editor noticed several similarities between the ____ conclusions.',
		'historians’', ['historian’s', 'historians', 'historians’s'],
		'Both historians own the conclusions. Form the regular plural first, then put the apostrophe after the final s.'
	)],
	'modifier-placement': [choice(
		'Which choice completes the sentence? Having compared all four drainage designs against the same rainfall data, ____.',
		'the engineers recommended the smallest design that met the safety margin',
		['the smallest design met the safety margin', 'the rainfall data supported the smallest design', 'the recommendation favored the smallest design'],
		'Put the people who carried out the comparison immediately after the opening modifier.'
	)],
	'sentence-boundaries': [choice(
		'The earliest catalogue describes the instrument as a flute ____ measurements of its mouthpiece suggest that it was a reed instrument.',
		'; however,', [', however,', 'however', '; although'],
		'Both clauses can stand alone. Use a semicolon before however and a comma after it.'
	)],
	'semicolons-colons': [choice(
		'The lab used two methods to check the estimate ____ weighing the dry samples and measuring the volume of displaced water.',
		':', [';', '.', 'no punctuation'],
		'The words before the blank form a complete sentence. A colon introduces the two methods that explain it.'
	)],
	'comma-usage': [choice(
		'The family donated only the photographs ____ showed the workshop before the renovation.',
		'that', [', that', '; that', ': that'],
		'The relative clause identifies which photographs were donated. Essential information takes no separating punctuation.'
	)],
	'words-in-context': [
		choice('The supervisor called the first set of measurements “provisional,” since the team would recalculate them once the instrument was repaired. What does “provisional” mean here?', 'subject to revision', ['made with a new instrument', 'sufficient to settle the question', 'based on rough estimates alone'], 'Future recalculation shows that the measurements are not final.'),
		choice('The newspaper described the long, indirect reply as “equivocal.” Readers could interpret it as either a promise or a refusal. What does “equivocal” mean here?', 'open to conflicting interpretations', ['unusually candid', 'too technical for readers', 'strongly dismissive'], 'The two possible readings signal ambiguity in the reply.'),
		choice('The two groups used different equipment, so the reviewers questioned whether their results were “commensurable.” What does “commensurable” mean here?', 'comparable on the same basis', ['easily repeated under the original conditions', 'confirmed by separate authorities', 'measured with no error'], 'The issue is whether results obtained in different ways can be compared using a common basis.'),
		choice('The botanist called the new specimen a “corollary” of the previous finding: if the earlier explanation was sound, this form should exist as well. What does “corollary” mean here?', 'a result that follows from a premise', ['independent evidence against a theory', 'a correction to an original estimate', 'an instance that cannot be classified'], 'The conditional phrase explains that the specimen is a consequence predicted by the earlier explanation.'),
		choice('The historian was careful to “qualify” her conclusion by stating that it applied only to the towns included in the records. What does “qualify” mean here?', 'limit the scope of', ['provide credentials for', 'settle the dispute about', 'repeat in different words'], 'Stating where the conclusion applies narrows its scope.'),
		choice('The edits “attenuated” the claim, changing “always prevents” to “may reduce.” What does “attenuated” mean here?', 'made less forceful', ['made easier to reproduce', 'made more technical', 'moved earlier in the document'], 'The change from absolute to tentative language weakens the force of the claim.'),
		choice('She asked the team to “reconcile” the two calendars after noticing that they listed the same hearing on different days. What does “reconcile” mean here?', 'bring into agreement', ['merge into a longer list', 'translate for a new audience', 'treat as unrelated schedules'], 'The conflicting dates need to be made consistent.'),
		choice('The report was “circumspect”: its authors separated what they had observed from what they could only speculate about. What does “circumspect” mean here?', 'careful about drawing conclusions', ['unlikely to include measurements', 'openly hostile to earlier work', 'quick to choose a side'], 'Separating observations from speculation shows caution about what can be claimed.'),
		choice('His “ostensible” reason for leaving was to catch a train. Later he admitted that he had actually wanted to avoid giving a speech. What does “ostensible” mean here?', 'presented as the reason', ['certain to be verified', 'shared by everyone attending', 'unexpected even to him'], 'The train was the stated explanation, while the later admission gives the actual reason.'),
		choice('The critic said the chapter’s introduction was “perfunctory”: it mentioned each required theme but did little to show how the themes fit together. What does “perfunctory” mean here?', 'done with little care or effort', ['too brief to meet the requirements', 'organized around a novel argument', 'written to persuade a skeptical reader'], 'The introduction meets the minimum requirements without thoughtfully developing them.')
	]
};
