import { describe, expect, it } from 'vitest';
import { compileContent } from './compile.ts';
import { renderRich } from './render.ts';

const taxonomy = {
	path: 'taxonomy.yaml',
	data: {
		exam: 'sat',
		name: 'SAT',
		disclaimer: 'x',
		sections: [
			{
				id: 'math',
				name: 'Math',
				secPerQuestion: 95,
				domains: [{ id: 'algebra', name: 'Algebra', blurb: 'b', skills: [{ id: 'lin', name: 'Linear' }] }]
			}
		]
	}
};
const techniques = {
	path: 'tech.yaml',
	data: [{ id: 'trick', name: 'Trick', oneLiner: 'Do the trick.', whenToUse: 'Always, really.', example: 'Example.' }]
};

function mcq(overrides: Record<string, unknown> = {}) {
	return {
		id: 'sat-m-lin-0001',
		rev: 1,
		difficulty: 1,
		timeSec: 45,
		format: 'mcq',
		stem: 'If $x + 1 = 3$, what is $x$?',
		choices: [
			{ id: 'A', text: '$1$' },
			{ id: 'B', text: '$2$' },
			{ id: 'C', text: '$3$' },
			{ id: 'D', text: '$4$' }
		],
		answer: 'B',
		shortcut: { technique: 'trick', trick: 'Subtract one.', steps: ['$x = 2$'], trap: 'Adding gives 4.', trapChoice: 'D' },
		explanation: 'Subtract 1 from both sides.',
		verify: { fn: 'x => x + 1 === 3', values: { A: 1, B: 2, C: 3, D: 4 } },
		meta: { author: 'test', status: 'ai-verified', reviewedBy: null },
		...overrides
	};
}

function build(item: Record<string, unknown>) {
	return compileContent({
		taxonomies: [taxonomy],
		techniques: [techniques],
		skills: [{ path: 'content/sat/math/lin.yaml', data: { exam: 'sat', section: 'math', domain: 'algebra', skill: 'lin', items: [item] } }]
	});
}

describe('content compile', () => {
	it('compiles a valid item', () => {
		const r = build(mcq());
		expect(r.errors).toEqual([]);
		expect(r.worlds[0]!.items[0]!.id).toBe('sat-m-lin-0001');
		expect(r.catalog.exams[0]!.worlds[0]!.itemCount).toBe(1);
	});
	it('catches a wrong answer key with verify', () => {
		const r = build(mcq({ answer: 'C' }));
		expect(r.errors.join('\n')).toMatch(/predicate is false for the answer C/);
	});
	it('catches a trap that is the right answer', () => {
		const r = build(mcq({ shortcut: { technique: 'trick', trick: 'Subtract one.', steps: ['x'], trap: 'trap text', trapChoice: 'B' } }));
		expect(r.errors.join('\n')).toMatch(/trapChoice must be a wrong choice/);
	});
	it('catches unknown techniques and bad math', () => {
		const r = build(mcq({ stem: 'Bad $\\frac{1}{$ math', shortcut: { technique: 'nope', trick: 'Subtract one.', steps: ['x'], trap: 'trap text' } }));
		const all = r.errors.join('\n');
		expect(all).toMatch(/unknown technique/);
		expect(all).toMatch(/render failed/);
	});
	it('skips drafts unless asked', () => {
		const r = build(mcq({ meta: { author: 't', status: 'draft', reviewedBy: null } }));
		expect(r.stats.published).toBe(0);
		expect(r.stats.skipped).toBe(1);
	});
});

describe('renderRich', () => {
	it('escapes HTML and keeps literal dollars', () => {
		const html = renderRich('Costs \\$5 <b>now</b>');
		expect(html).toContain('$5');
		expect(html).toContain('&lt;b&gt;');
	});
	it('renders math and blanks', () => {
		expect(renderRich('$x^2$')).toContain('katex');
		expect(renderRich('The ____ ran.')).toContain('class="blank"');
	});
	it('rejects unbalanced dollars', () => {
		expect(() => renderRich('cost $5')).toThrow(/Unbalanced/);
	});
});
