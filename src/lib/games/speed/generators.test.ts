// Every Speed Math generator is checked independently: the test re-reads the prompt the
// player sees, works the answer out with its own small evaluator, and compares.
import { describe, expect, it } from 'vitest';
import { makeRng } from '../rng.ts';
import { GEN_IDS, GENERATORS, levelFor, nextProblem, speedPoints, type GenId, type Level, type Problem } from './generators.ts';

const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Display text → plain ASCII math: × ÷ − and superscripts. */
function plain(s: string): string {
	return s
		.replace(/×/g, '*')
		.replace(/÷/g, '/')
		.replace(/−/g, '-')
		.replace(/·/g, '*')
		.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => '^' + [...m].map((c) => SUPS.indexOf(c)).join(''));
}

/** Minimal recursive-descent evaluator: + - * / ^, brackets, unary minus. */
function evaluate(expr: string): number {
	const src = expr.replace(/\s+/g, '');
	let i = 0;
	const peek = () => src[i];
	function num(): number {
		const m = /^\d+(\.\d+)?/.exec(src.slice(i));
		if (!m) throw new Error(`bad number at ${i} in ${expr}`);
		i += m[0].length;
		return Number(m[0]);
	}
	function atom(): number {
		if (peek() === '-') {
			i++;
			return -atom();
		}
		if (peek() === '(') {
			i++;
			const v = sum();
			if (src[i++] !== ')') throw new Error(`missing ) in ${expr}`);
			return v;
		}
		return num();
	}
	function pow(): number {
		const b = atom();
		if (peek() === '^') {
			i++;
			return b ** pow();
		}
		return b;
	}
	function product(): number {
		let v = pow();
		while (peek() === '*' || peek() === '/') {
			const op = src[i++];
			const r = pow();
			v = op === '*' ? v * r : v / r;
		}
		return v;
	}
	function sum(): number {
		let v = product();
		while (peek() === '+' || peek() === '-') {
			const op = src[i++];
			const r = product();
			v = op === '+' ? v + r : v - r;
		}
		return v;
	}
	const v = sum();
	if (i !== src.length) throw new Error(`trailing input in ${expr}`);
	return v;
}

/** Substitute x (with implicit multiplication) and check both sides of an equation. */
function equationHolds(eq: string, x: number): boolean {
	const [l, r] = plain(eq).split('=');
	const sub = (s: string) => s.replace(/(\d)x/g, '$1*x').replace(/x/g, `(${x})`);
	return Math.abs(evaluate(sub(l!)) - evaluate(sub(r!))) < 1e-9;
}

const nums = (s: string) => [...plain(s).matchAll(/-?\d+(\.\d+)?/g)].map((m) => Number(m[0]));

/** Independent answer for each generator, worked out from the prompt only. */
const SOLVE: Record<GenId, (q: Problem) => boolean> = {
	'add-sub': (q) => evaluate(plain(q.prompt)) === q.answer,
	'times-table': (q) => evaluate(plain(q.prompt)) === q.answer,
	'times-shortcut': (q) => evaluate(plain(q.prompt)) === q.answer,
	divide: (q) => evaluate(plain(q.prompt)) === q.answer,
	'squares-roots': (q) => {
		if (q.prompt.startsWith('√')) return q.answer > 0 && q.answer * q.answer === Number(q.prompt.slice(1));
		return evaluate(plain(q.prompt)) === q.answer;
	},
	negatives: (q) => evaluate(plain(q.prompt)) === q.answer,
	'order-ops': (q) => evaluate(plain(q.prompt)) === q.answer,
	'percent-of': (q) => {
		const [pct, n] = nums(q.prompt);
		return Math.abs((pct! / 100) * n! - q.answer) < 1e-9;
	},
	'percent-change': (q) => {
		const [n, pct] = nums(q.prompt);
		const f = q.prompt.includes('increased') ? 1 + pct! / 100 : 1 - pct! / 100;
		return Math.abs(n! * f - q.answer) < 1e-9;
	},
	'fraction-of': (q) => {
		const [a, b, n] = nums(q.prompt);
		return Math.abs((a! / b!) * n! - q.answer) < 1e-9;
	},
	'equiv-fraction': (q) => {
		const [l, r] = q.prompt.replace('?', String(q.answer)).split('=');
		return Math.abs(evaluate(l!) - evaluate(r!)) < 1e-9;
	},
	powers: (q) => evaluate(plain(q.prompt)) === q.answer,
	'exponent-rules': (q) => {
		// Check numerically with x = 2: both sides must agree when n is the answer.
		const eq = plain(q.prompt).replace('ⁿ', `^(${q.answer})`).replace(/x/g, '2');
		const [l, r] = eq.split('=');
		return Math.abs(evaluate(l!) - evaluate(r!)) < 1e-9;
	},
	'one-step': (q) => equationHolds(q.prompt, q.answer),
	'two-step': (q) => equationHolds(q.prompt, q.answer),
	'function-eval': (q) => {
		const rhs = plain(q.prompt).split('=')[1]!;
		const input = nums(q.ask)[0]!;
		const v = evaluate(rhs.replace(/(\d)x/g, '$1*x').replace(/x/g, `(${input})`));
		return v === q.answer;
	},
	slope: (q) => {
		const [x1, y1, x2, y2] = nums(q.prompt);
		return (y2! - y1!) / (x2! - x1!) === q.answer;
	},
	mean: (q) => {
		const ns = nums(q.prompt);
		return ns.reduce((a, b) => a + b, 0) / ns.length === q.answer;
	},
	proportion: (q) => {
		const [l, r] = q.prompt.replace('?', String(q.answer)).split('=');
		const [a, b] = l!.split(':').map(Number);
		const [c, d] = r!.split(':').map(Number);
		return a! * d! === b! * c!;
	}
};

const LEVELS: Level[] = [1, 2, 3];
const RUNS = 400;

describe('speed math generators', () => {
	it('has about 15+ generators with unique ids, all registered', () => {
		expect(GENERATORS.length).toBeGreaterThanOrEqual(15);
		expect(new Set(GENERATORS.map((g) => g.id)).size).toBe(GENERATORS.length);
		expect(GENERATORS.map((g) => g.id).sort()).toEqual([...GEN_IDS].sort());
	});

	for (const g of GENERATORS) {
		describe(g.id, () => {
			for (const level of LEVELS.filter((l) => l >= g.minLevel)) {
				it(`level ${level}: answers are correct, integer and clean`, () => {
					const rng = makeRng(1000 * level + g.id.length);
					for (let k = 0; k < RUNS; k++) {
						const q = g.make(rng, level);
						expect(q.gen).toBe(g.id);
						expect(Number.isInteger(q.answer), `${q.prompt} → ${q.answer}`).toBe(true);
						expect(Math.abs(q.answer)).toBeLessThan(100000);
						expect(q.prompt).not.toMatch(/NaN|undefined|Infinity|--|\+ -|\+ −/);
						expect(q.prompt.trim()).toBe(q.prompt);
						expect(q.ask.length).toBeGreaterThan(0);
						expect(q.trick.length).toBeGreaterThan(10);
						expect(SOLVE[g.id](q), `${q.prompt} ${q.ask} ${q.answer}`).toBe(true);
					}
				});
			}
		});
	}

	it('is reproducible from a seed', () => {
		const run = (seed: number) => {
			const rng = makeRng(seed);
			const out: string[] = [];
			let last: GenId | undefined;
			for (let k = 0; k < 30; k++) {
				const q = nextProblem(rng, levelFor(k), last);
				last = q.gen;
				out.push(`${q.prompt}|${q.answer}`);
			}
			return out;
		};
		expect(run(42)).toEqual(run(42));
		expect(run(42)).not.toEqual(run(43));
	});

	it('never repeats a generator twice in a row and respects levels', () => {
		const rng = makeRng(7);
		let last: GenId | undefined;
		for (let k = 0; k < 500; k++) {
			const level = levelFor(k % 20);
			const q = nextProblem(rng, level, last);
			expect(q.gen).not.toBe(last);
			expect(GENERATORS.find((g) => g.id === q.gen)!.minLevel).toBeLessThanOrEqual(level);
			last = q.gen;
		}
	});

	it('scores more at higher levels and combos', () => {
		expect(speedPoints(1, 1)).toBe(10);
		expect(speedPoints(3, 1)).toBe(20);
		expect(speedPoints(2, 2)).toBe(30);
	});
});
