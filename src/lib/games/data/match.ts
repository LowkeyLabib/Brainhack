// Match seed boards: SAT-style vocabulary, 4 pairs per board. Within a board the meanings
// are far enough apart that each word fits exactly one. Checked in data.test.ts.

export interface MatchPair {
	term: string;
	meaning: string;
}

export interface MatchBoard {
	id: string;
	pairs: [MatchPair, MatchPair, MatchPair, MatchPair];
}

const b = (id: string, ...p: [string, string][]): MatchBoard => ({
	id,
	pairs: p.map(([term, meaning]) => ({ term, meaning })) as MatchBoard['pairs']
});

const extraPairs: [string, string][] = [
	['deteriorate', 'to get worse'], ['ample', 'more than sufficient'], ['divergent', 'moving in different directions'], ['annually', 'once a year'],
	['durable', 'able to withstand heavy use'], ['defer', 'to postpone'], ['devise', 'to invent a plan or method'], ['unobstructed', 'clear of barriers'],
	['rigid', 'inflexible'], ['exhaustive', 'leaving nothing out'], ['coordinate', 'to organise to work together'], ['inconclusive', 'unable to settle a question'],
	['porous', 'full of small openings'], ['chronological', 'arranged in time order'], ['tangible', 'able to be felt or touched'], ['translucent', 'allowing some light through'],
	['reinstatement', 'return to a former position'], ['aggregate', 'a total formed by combining parts'], ['insular', 'uninterested in outside ideas'], ['meander', 'to follow a winding path']
];

export const MATCH_BOARDS: MatchBoard[] = [
	b('m01', ['abate', 'to lessen in strength'], ['candid', 'honest and direct'], ['ephemeral', 'lasting a short time'], ['prolific', 'producing a lot']),
	b('m02', ['meticulous', 'very careful with details'], ['ambiguous', 'open to more than one meaning'], ['benevolent', 'kind and generous'], ['scrutinize', 'to examine closely']),
	b('m03', ['pragmatic', 'practical, focused on results'], ['obsolete', 'no longer in use'], ['tenacious', 'refusing to give up'], ['mitigate', 'to make less severe']),
	b('m04', ['elusive', 'hard to catch or pin down'], ['frugal', 'careful with money'], ['lucid', 'clear and easy to understand'], ['reconcile', 'to bring back into agreement']),
	b('m05', ['anomaly', 'something that breaks the pattern'], ['corroborate', 'to confirm with evidence'], ['diligent', 'hardworking and steady'], ['impartial', 'not taking sides']),
	b('m06', ['arbitrary', 'based on chance, not reason'], ['concise', 'brief but complete'], ['resilient', 'quick to recover'], ['undermine', 'to weaken gradually']),
	b('m07', ['advocate', 'to publicly support'], ['complacent', 'too satisfied to improve'], ['novel', 'new and original'], ['superfluous', 'more than is needed']),
	b('m08', ['convey', 'to communicate or carry'], ['deter', 'to discourage from acting'], ['robust', 'strong and sturdy'], ['skeptical', 'inclined to doubt']),
	b('m09', ['dubious', 'not to be trusted'], ['empirical', 'based on observation'], ['innate', 'present from birth'], ['venerate', 'to deeply respect']),
	b('m10', ['augment', 'to increase or add to'], ['cursory', 'quick and not thorough'], ['disparate', 'very different from each other'], ['feasible', 'possible to do']),
	b('m11', ['inherent', 'built into the nature of'], ['lament', 'to express sorrow over'], ['ostensible', 'seeming true on the surface'], ['reticent', 'slow to share thoughts']),
	b('m12', ['alleviate', 'to ease pain or trouble'], ['conspicuous', 'easy to notice'], ['hypothesis', 'a testable explanation'], ['zealous', 'full of eager energy']),
	b('m13', ['comprehensive', 'covering everything'], ['deplete', 'to use up'], ['jeopardize', 'to put at risk'], ['ubiquitous', 'found everywhere']),
	b('m14', ['affluent', 'wealthy'], ['contemplate', 'to think about deeply'], ['hinder', 'to get in the way of'], ['tentative', 'not yet final or certain']),
	b('m15', ['indifferent', 'not caring either way'], ['scrupulous', 'careful to do what is right'], ['synthesize', 'to combine into a whole'], ['erratic', 'unpredictable, irregular']),
	b('m16', ['adept', 'highly skilled'], ['consensus', 'general agreement'], ['profound', 'very deep or great'], ['refute', 'to prove wrong']),
	b('m17', ['compel', 'to force to act'], ['diminish', 'to make or become smaller'], ['intricate', 'full of detailed parts'], ['pervasive', 'spread throughout']),
	b('m18', ['credible', 'believable'], ['nuance', 'a subtle difference'], ['precarious', 'dangerously unstable'], ['vindicate', 'to clear of blame']),
	b('m19', ['articulate', 'to express clearly'], ['cultivate', 'to develop over time'], ['inevitable', 'certain to happen'], ['trivial', 'of little importance']),
	b('m20', ['assert', 'to state with confidence'], ['dormant', 'inactive for now'], ['exacerbate', 'to make worse'], ['versatile', 'able to do many things']),
	b('m21', ['discern', 'to notice or tell apart'], ['incentive', 'a reason to act'], ['paradox', 'a true-seeming contradiction'], ['volatile', 'likely to change suddenly']),
	b('m22', ['emulate', 'to copy someone you admire'], ['integral', 'necessary to the whole'], ['meager', 'small in amount'], ['prudent', 'wise and cautious']),
	b('m23', ['catalyst', 'something that sparks change'], ['aesthetic', 'about beauty or art'], ['convoluted', 'overly complicated'], ['sustain', 'to keep going']),
	b('m24', ['substantiate', 'to support with proof'], ['arduous', 'hard and tiring'], ['benign', 'harmless'], ['facilitate', 'to make easier']),
	b('m25', ['depict', 'to show or describe'], ['anecdote', 'a short personal story'], ['insightful', 'showing deep understanding'], ['imminent', 'about to happen']),
	...Array.from({ length: extraPairs.length / 4 }, (_, i) => b(`m-local-${i + 1}`, ...extraPairs.slice(i * 4, i * 4 + 4)))
];
