// Compiled content shapes consumed by the app. Produced by scripts/build-content.ts.
// All *Html fields are pre-rendered (escaped text + KaTeX) at build time.

export type ChoiceId = 'A' | 'B' | 'C' | 'D';

export interface ShortcutPlay {
	technique: string;
	trickHtml: string;
	stepsHtml: string[];
	trapHtml: string;
	trapChoice?: ChoiceId;
}

export type EvidenceFigureData = {
	title: string;
	rowHeading: string;
	columns: readonly string[];
	rows: readonly (readonly [label: string, ...values: number[]])[];
} & ({ kind: 'table' } | { kind: 'bar'; maximum: number });

interface BasePlay {
	id: string;
	rev: number;
	exam: string;
	world: string;
	skill: string;
	difficulty: number;
	timeSec: number;
	explanationHtml: string;
	verified: 'ai' | 'human' | 'template' | 'practice';
}

export interface McqPlay extends BasePlay {
	format: 'mcq';
	passageHtml?: string;
	figure?: EvidenceFigureData;
	stemHtml: string;
	choices: { id: ChoiceId; html: string }[];
	answer: ChoiceId;
	shortcut: ShortcutPlay;
}

export interface GridPlay extends BasePlay {
	format: 'grid';
	passageHtml?: string;
	stemHtml: string;
	answer: { value: string; accept: string[] };
	shortcut: ShortcutPlay;
}

export interface MatchPlay extends BasePlay {
	format: 'match';
	promptHtml: string;
	pairs: { term: string; meaning: string }[];
}

export interface SpotErrorPlay extends BasePlay {
	format: 'spot-error';
	segments: string[];
	errorIndex: number;
	fix: string;
	options: string[];
	rule: string;
	shortcut: ShortcutPlay;
}

export type PlayItem = McqPlay | GridPlay | MatchPlay | SpotErrorPlay;
/** Formats the round screen can play today. */
export type QuestionItem = McqPlay | GridPlay;

export interface Technique {
	id: string;
	name: string;
	oneLinerHtml: string;
	whenToUseHtml: string;
	exampleHtml: string;
}

export interface SkillInfo {
	id: string;
	name: string;
	itemCount: number;
}

export interface WorldInfo {
	/** `${exam}-${domain}`, e.g. sat-algebra. Also the generated file name. */
	id: string;
	exam: string;
	section: string;
	sectionName: string;
	domain: string;
	name: string;
	blurb: string;
	secPerQuestion: number;
	skills: SkillInfo[];
	itemCount: number;
}

export interface ExamInfo {
	id: string;
	name: string;
	disclaimer: string;
	worlds: WorldInfo[];
}

export interface Catalog {
	builtAt: string;
	exams: ExamInfo[];
	techniques: Record<string, Technique>;
}

export interface WorldData {
	world: string;
	items: PlayItem[];
}
