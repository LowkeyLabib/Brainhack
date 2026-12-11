// Spot the Error seed sentences. Segments join with single spaces into the sentence the
// player sees; exactly one segment (errorIndex) breaks a standard-English convention, and
// `fix` is what that segment should say. Checked in data.test.ts.

export const SPOT_RULES = {
	'subject-verb': {
		name: 'Subject–verb agreement',
		rule: 'A verb matches its true subject in number. Skip prepositional phrases ("of the…") and extra clauses to find it.'
	},
	'pronoun-agreement': {
		name: 'Pronoun agreement',
		rule: 'A pronoun matches the noun it stands for: one company or team is "it", several things are "they".'
	},
	'pronoun-case': {
		name: 'Pronoun case',
		rule: 'Subjects take I, he, she, we, they; objects (after verbs and prepositions) take me, him, her, us, them. Use "myself" only when "I" is also the subject.'
	},
	'verb-tense': {
		name: 'Verb tense and form',
		rule: 'Keep the tense in step with the time words around it, and use the right past participle after has, have or had.'
	},
	modifier: {
		name: 'Modifier placement',
		rule: 'An opening phrase describes whoever or whatever comes right after the comma. Make that the thing doing the action.'
	},
	'run-on': {
		name: 'Run-ons and comma splices',
		rule: 'Two complete sentences cannot be joined by a comma alone or by nothing. Use a period, a semicolon, or a comma plus and/but/so.'
	},
	semicolon: {
		name: 'Semicolons',
		rule: 'A semicolon joins two complete sentences. If either side cannot stand alone, use a comma instead.'
	},
	colon: {
		name: 'Colons',
		rule: 'A colon comes after a complete sentence and introduces a list or explanation. Never put one right after a verb or between a verb and its object.'
	},
	apostrophe: {
		name: 'Possessives and apostrophes',
		rule: "Singular owner: add 's. Plural ending in s: add only '. \"Its\" (no apostrophe) shows ownership; \"it's\" means \"it is\"."
	},
	comma: {
		name: 'Commas',
		rule: 'No single comma between a subject and its verb. Extra information about a named person goes inside a pair of commas.'
	},
	parallelism: {
		name: 'Parallel structure',
		rule: 'Items in a list take the same form: hiking, swimming and riding, not hiking, swimming and to ride.'
	}
} as const;

export type SpotRule = keyof typeof SPOT_RULES;

export interface SpotItem {
	id: string;
	segments: string[];
	errorIndex: number;
	fix: string;
	rule: SpotRule;
	/** Why this sentence breaks the rule, in one line. */
	why: string;
}

const s = (id: string, rule: SpotRule, segments: string[], errorIndex: number, fix: string, why: string): SpotItem => ({
	id,
	rule,
	segments,
	errorIndex,
	fix,
	why
});

const agreementSubjects = [
	['The lid of the bins', 'fits'], ['The handles on the drawer', 'fit'],
	['The corner of the boxes', 'fits'], ['The papers in the envelope', 'fit'],
	['The label on the bottles', 'fits'], ['The tools in the toolbox', 'fit'],
	['The cable for the speakers', 'fits'], ['The wires from the lamp', 'fit'],
	['The cap for the markers', 'fits'], ['The rings on the binder', 'fit']
] as const;

const singularOwners = ['pilot', 'tailor', 'baker', 'forester', 'gardener', 'musician', 'technician', 'instructor', 'guide', 'receptionist'];

export const SPOT_ITEMS: SpotItem[] = [
	// Subject–verb agreement
	s('s01', 'subject-verb', ['The collection of rare stamps', 'were displayed', "in the museum's", 'east wing.'], 1, 'was displayed', 'The subject is "collection" (one thing); "of rare stamps" is just a describing phrase.'),
	s('s02', 'subject-verb', ['Each of the volunteers', 'have signed', 'the safety form', 'before the hike.'], 1, 'has signed', '"Each" is singular, so it takes "has".'),
	s('s03', 'subject-verb', ['Neither the coach nor the players', 'was ready', 'for the sudden', 'change in weather.'], 1, 'were ready', 'With neither…nor, the verb agrees with the nearer subject: "players" is plural.'),
	s('s04', 'subject-verb', ['Along the riverbank', 'grows', 'dozens of wildflowers', 'every April.'], 1, 'grow', 'The sentence is flipped: the subject "dozens of wildflowers" comes after the verb and is plural.'),
	s('s05', 'subject-verb', ['The results of the survey,', 'which was conducted last fall,', 'shows', 'a clear trend.'], 2, 'show', 'Skip the "which" clause: the subject is "results", which is plural.'),
	s('s06', 'subject-verb', ['There is', 'several reasons', 'to start', 'the project early.'], 0, 'There are', 'After "there", the verb agrees with what follows: "several reasons" is plural.'),
	s('s07', 'subject-verb', ['The team of engineers', 'is testing', 'a bridge design that', 'resist strong winds.'], 3, 'resists strong winds.', '"That" stands for "design", which is singular, so the verb is "resists".'),
	s('s08', 'subject-verb', ['One of the windows', 'in the old barn', 'are broken', 'after the storm.'], 2, 'is broken', 'The subject is "one", not "windows".'),
	s('s09', 'subject-verb', ['The price of the tickets', 'have risen', 'sharply', 'this year.'], 1, 'has risen', 'The subject is "price" (singular); "of the tickets" is a describing phrase.'),

	// Pronoun agreement
	s('s10', 'pronoun-agreement', ['The company', 'announced', 'that they would open', 'a new office in May.'], 2, 'that it would open', 'One company is "it", not "they".'),
	s('s11', 'pronoun-agreement', ['The birds left', 'the island in autumn,', 'but each spring it returns', 'to the same cliffs.'], 2, 'but each spring they return', 'The pronoun stands for "birds", which is plural.'),
	s('s12', 'pronoun-agreement', ['When the committee', 'finished its review,', 'they sent', 'the report to the mayor.'], 2, 'it sent', 'The committee is one group, and the sentence already calls it "its".'),
	s('s13', 'pronoun-agreement', ["The museum's paintings", 'are valuable because', 'it was made', 'by early masters.'], 2, 'they were made', 'The pronoun stands for "paintings", which is plural.'),
	s('s14', 'pronoun-agreement', ['A good recipe', 'lists their ingredients', 'in the order', 'they are used.'], 1, 'lists its ingredients', 'The ingredients belong to "a recipe", one thing: "its".'),
	s('s15', 'pronoun-agreement', ['Each of the paintings', 'has', 'their own frame', 'made of oak.'], 2, 'its own frame', '"Each" is singular, so the frame is "its" own.'),

	// Pronoun case
	s('s16', 'pronoun-case', ['The award', 'was shared by', 'Maya and I', 'at the ceremony.'], 2, 'Maya and me', 'After the preposition "by", use the object form. Drop "Maya and": "shared by me".'),
	s('s17', 'pronoun-case', ['Between you and I,', 'the second draft', 'is much stronger', 'than the first.'], 0, 'Between you and me,', '"Between" is a preposition, so it takes the object form "me".'),
	s('s18', 'pronoun-case', ['Him and his sister', 'built the robot', 'for the regional', 'science fair.'], 0, 'He and his sister', 'This is the subject of "built", so use "he". Test it alone: "He built the robot".'),
	s('s19', 'pronoun-case', ['The librarian', 'asked Jon and', 'myself', 'to shelve the new books.'], 2, 'me', '"Myself" needs "I" as the subject earlier. Here the object form "me" is right.'),

	// Verb tense and form
	s('s20', 'verb-tense', ['Yesterday the orchestra', 'performs', 'a symphony', 'that few had heard before.'], 1, 'performed', '"Yesterday" puts the action in the past.'),
	s('s21', 'verb-tense', ['By the time the bus arrived,', 'we have waited', 'for nearly', 'an hour.'], 1, 'we had waited', 'Waiting happened before a past event ("arrived"), so use the past perfect "had waited".'),
	s('s22', 'verb-tense', ['Last summer, Priya', 'volunteers', 'at an animal shelter', 'near her home.'], 1, 'volunteered', '"Last summer" is finished time, so the verb is past tense.'),
	s('s23', 'verb-tense', ['The scientist', 'has wrote', 'three papers', 'on coral reefs.'], 1, 'has written', 'After "has", use the past participle: "written", not "wrote".'),
	s('s24', 'verb-tense', ['Next year, the city', 'opened', 'a new library', 'downtown.'], 1, 'will open', '"Next year" points to the future.'),
	s('s25', 'verb-tense', ['The river', 'had rose', 'two feet overnight', 'after the storm.'], 1, 'had risen', 'After "had", use the past participle: "risen".'),
	s('s26', 'verb-tense', ['If the volunteers', 'had known about the storm,', 'they will have', 'stayed home.'], 2, 'they would have', 'An "if…had known" condition about the past pairs with "would have".'),

	// Modifiers
	s('s27', 'modifier', ['Walking to school,', 'the rain', 'soaked my shoes', 'completely.'], 0, 'As I was walking to school,', 'As written, the rain is walking to school. Name the walker in the opening phrase.'),
	s('s28', 'modifier', ['After finishing the essay,', 'the printer jammed', 'on the last page.'], 0, 'After Ana finished the essay,', 'The printer did not finish the essay. Say who did.'),
	s('s29', 'modifier', ['Built in 1889,', 'millions of tourists visit the tower', 'every year.'], 1, 'the tower draws millions of tourists', 'The tower was built in 1889, not the tourists, so the tower must come right after the comma.'),
	s('s30', 'modifier', ['Hungry after the long hike,', 'the sandwiches were quickly eaten by the campers', 'at the trailhead.'], 1, 'the campers quickly ate the sandwiches', 'The campers were hungry, not the sandwiches.'),
	s('s31', 'modifier', ['While reading the map,', 'a wrong turn was taken by the hikers', 'near the creek.'], 1, 'the hikers took a wrong turn', 'The hikers were reading the map, so they come right after the comma.'),

	// Run-ons and comma splices
	s('s32', 'run-on', ['The storm knocked out', 'the power, we lit', 'candles', 'and played cards.'], 1, 'the power, so we lit', 'Two full sentences joined by a comma alone: add "so" (or use a period).'),
	s('s33', 'run-on', ['Jamal trained', 'every morning, his times', 'improved', 'steadily.'], 1, 'every morning, and his times', 'Two full sentences need more than a comma: add "and".'),
	s('s34', 'run-on', ['The bakery', 'opens at six the line', 'starts forming', 'at five.'], 1, 'opens at six; the line', 'Two sentences run together with nothing between them. A semicolon fixes it.'),
	s('s35', 'run-on', ['The plan', 'seemed simple, however, it', 'failed', 'on the first try.'], 1, 'seemed simple; however, it', '"However" does not join sentences. Put a semicolon before it.'),

	// Semicolons
	s('s36', 'semicolon', ['Although the trail was steep;', 'the hikers', 'reached the summit', 'by noon.'], 0, 'Although the trail was steep,', '"Although the trail was steep" cannot stand alone, so it takes a comma.'),
	s('s37', 'semicolon', ['Our garden', 'produced tomatoes; which we', 'shared with', 'the neighbors.'], 1, 'produced tomatoes, which we', '"Which we shared with the neighbors" is not a full sentence, so use a comma.'),

	// Colons
	s('s38', 'colon', ['The menu includes', 'three options; soup,', 'salad,', 'and pasta.'], 1, 'three options: soup,', 'A list after a complete sentence is introduced by a colon, not a semicolon.'),
	s('s39', 'colon', ['The kit', 'contains: a compass,', 'a whistle,', 'and a flashlight.'], 1, 'contains a compass,', 'No colon between a verb and its object. "The kit contains" is not a complete thought.'),
	s('s40', 'colon', ['The lab had one rule', 'that nobody broke, never', 'eat near the equipment.'], 1, 'that nobody broke: never', 'The rule is an explanation that follows a complete sentence, so it takes a colon.'),

	// Possessives and apostrophes
	s('s41', 'apostrophe', ['The two companies', 'merged their', 'research teams after', "the companies's profits fell."], 3, "the companies' profits fell.", "A plural that ends in s takes only an apostrophe: companies'."),
	s('s42', 'apostrophe', ['The cat', "licked it's paw", 'and curled up', 'by the fire.'], 1, 'licked its paw', '"It\'s" means "it is". The possessive is "its".'),
	s('s43', 'apostrophe', ["Several students'", 'presented their projects', 'at the fair.'], 0, 'Several students', 'Nothing belongs to the students here; they are just the subject. No apostrophe.'),
	s('s44', 'apostrophe', ["The childrens' choir", 'sang two songs', "at the town's", 'winter festival.'], 0, "The children's choir", '"Children" is already plural without an s, so add \'s.'),

	// Commas
	s('s45', 'comma', ['The students who finished early,', 'were allowed', 'to leave.'], 0, 'The students who finished early', 'Never put a single comma between a subject and its verb.'),
	s('s46', 'comma', ['Dr. Ruiz', 'who teaches biology, will', 'lead the trip.'], 0, 'Dr. Ruiz,', 'Extra information about a named person sits inside a pair of commas. The opening comma is missing.'),
	s('s47', 'comma', ['The recipe calls for', 'flour, sugar, and,', 'two eggs.'], 1, 'flour, sugar, and', 'No comma after "and" in a list.'),

	// Parallel structure
	s('s48', 'parallelism', ['On weekends, Lena likes', 'hiking, swimming,', 'and to ride', 'her bike.'], 2, 'and riding', 'The list starts with -ing words, so the last item must be "riding" too.'),
	...agreementSubjects.map(([subject, verb], i) => s(
		`s-local-agreement-${i + 1}`, 'subject-verb', [subject, verb === 'fits' ? 'fit' : 'fits', 'snugly', 'in the storage cabinet.'],
		1, verb, `The subject is “${subject.split(' ')[1]},” so the present-tense verb is “${verb}.”`
	)),
	...singularOwners.map((owner, i) => s(
		`s-local-owner-${i + 1}`, 'apostrophe', ['The name tag belongs', `to one ${owner}, and`, `the ${owner}s initials`, 'are printed on it.'],
		2, `the ${owner}’s initials`, 'One person owns the name tag, so the apostrophe goes before the s.'
	))
];
