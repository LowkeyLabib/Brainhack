import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { checkItem, nearestDuplicate, similarity } from './checks.ts';
import { loadContent } from './content.ts';
import { planSlots } from './prompts.ts';
import { toSource, type Blueprint, type GenItem } from './schemas.ts';
import { itemYaml } from './write.ts';

const bp: Blueprint = {
	exam: 'sat',
	section: 'math',
	domain: 'algebra',
	skill: 'linear-inequalities',
	idPrefix: 'sat-m-alg-ineq',
	description: 'test',
	subskills: ['x'],
	techniques: ['flip-the-sign'],
	traps: ['x'],
	formats: { mcq: 7, grid: 3 },
	difficulty: { '1': 1, '2': 2, '3': 3, '4': 3, '5': 1 },
	notes: []
};

const good: GenItem = {
	format: 'mcq',
	difficulty: 2,
	timeSec: 50,
	passage: null,
	stem: 'Which of the following is the solution to $-3x + 4 > 16$?',
	choices: [
		{ id: 'A', text: '$x > -4$' },
		{ id: 'B', text: '$x < -4$' },
		{ id: 'C', text: '$x > 4$' },
		{ id: 'D', text: '$x < 4$' }
	],
	workings: 'Subtract 4, divide by -3 and flip: x < -4. Only B matches.',
	answer: 'B',
	accept: null,
	shortcut: {
		technique: 'flip-the-sign',
		trick: 'Dividing by $-3$ flips the sign.',
		steps: ['$-3x > 12$', '$x < -4$'],
		trap: 'Keeping $>$ after dividing by $-3$ gives $x > -4$.',
		trapChoice: 'A'
	},
	distractors: [
		{ choice: 'A', why: 'Forgot to flip the sign.' },
		{ choice: 'C', why: 'Lost the negative and kept $>$.' },
		{ choice: 'D', why: 'Lost the negative but flipped.' }
	],
	explanation: 'Subtract 4: $-3x > 12$.\n\nDivide by $-3$ and flip: $x < -4$.',
	verify: {
		fn: '({op, k}) => op === "<" && k === 12 / -3',
		values: { A: '{"op":">","k":-4}', B: '{"op":"<","k":-4}', C: '{"op":">","k":4}', D: '{"op":"<","k":4}' }
	},
	newTechnique: null
};

describe('planSlots', () => {
	it('follows the blueprint mix for the full count', () => {
		const slots = planSlots(bp, 10);
		expect(slots.filter((s) => s.format === 'grid')).toHaveLength(3);
		expect(slots.map((s) => s.difficulty)).toEqual([1, 2, 2, 3, 3, 3, 4, 4, 4, 5]);
	});
	it('spreads a small count across difficulties', () => {
		const slots = planSlots(bp, 2);
		expect(slots).toHaveLength(2);
		expect(slots[0]!.difficulty).toBeLessThan(slots[1]!.difficulty);
	});
});

describe('checks', () => {
	const tree = loadContent();
	it('accepts a well-formed item', () => {
		const r = checkItem(toSource(good, 'sat-m-alg-ineq-9999', 'ai-verified'), good, bp, tree, []);
		expect(r.errors).toEqual([]);
	});
	it('rejects a wrong key through the verify predicate', () => {
		const bad = { ...good, answer: 'A', shortcut: { ...good.shortcut, trapChoice: 'B' as const } };
		bad.distractors = [
			{ choice: 'B', why: 'x' },
			{ choice: 'C', why: 'x' },
			{ choice: 'D', why: 'x' }
		];
		const r = checkItem(toSource(bad, 'sat-m-alg-ineq-9999', 'ai-verified'), bad, bp, tree, []);
		expect(r.errors.join('\n')).toMatch(/verify/);
	});
	it('requires verify for math, trapChoice for mcq and a known technique', () => {
		const bad = { ...good, verify: null, shortcut: { ...good.shortcut, trapChoice: null, technique: 'nope' } };
		const errs = checkItem(toSource(bad, 'sat-m-alg-ineq-9999', 'ai-verified'), bad, bp, tree, []).errors.join('\n');
		expect(errs).toMatch(/verify predicate/);
		expect(errs).toMatch(/trapChoice/);
		expect(errs).toMatch(/unknown technique/);
	});
	it('catches broken KaTeX', () => {
		const bad = { ...good, stem: 'Solve $-3x + 4 > 16' };
		expect(checkItem(toSource(bad, 'sat-m-alg-ineq-9999', 'ai-verified'), bad, bp, tree, []).ok).toBe(false);
	});
	it('flags near-duplicates but not new numbers in a new setup', () => {
		expect(similarity('If 3x - 7 > 2, what is x?', 'If 3x - 7 > 2, what is x?')).toBe(1);
		const pool = [{ id: 'a', text: 'A gym charges $30 per month plus a $50 fee. What is the greatest number of months?' }];
		expect(nearestDuplicate('A gym charges $30 per month plus a $50 fee. What is the greatest number of months?', pool)!.score).toBe(1);
		expect(nearestDuplicate('Which point (x, y) satisfies y > 2x + 1 and y < 5?', pool)!.score).toBeLessThan(0.2);
	});
});

describe('itemYaml', () => {
	it('round-trips under items:', () => {
		const item = toSource(good, 'sat-m-alg-ineq-0001', 'checked');
		const text = `exam: sat\nitems:\n${itemYaml(item, ['blind solver 1 answered A'])}`;
		const parsed = parse(text) as { items: Record<string, unknown>[] };
		expect(parsed.items[0]).toEqual(item);
		expect(text).toContain('# flag: blind solver 1 answered A');
	});
});
