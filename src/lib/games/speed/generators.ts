// Speed Math question generators (PLAN.md §3 "Speed-math generators", §4 "Mini-games").
// Each one makes an endless stream of clean mental-math problems at three levels.
// Every answer is an integer, so the number pad never needs decimals or fractions.
import { int, pick, type Rng } from '../rng.ts';

export type Level = 1 | 2 | 3;

export interface Problem {
	gen: GenId;
	/** The expression or equation, shown big. Uses × ÷ − for display. */
	prompt: string;
	/** Label before the answer box, e.g. "=" or "x =". */
	ask: string;
	answer: number;
	/** The shortcut, shown after a miss. */
	trick: string;
}

export const GEN_IDS = [
	'add-sub',
	'times-table',
	'times-shortcut',
	'divide',
	'squares-roots',
	'negatives',
	'order-ops',
	'percent-of',
	'percent-change',
	'fraction-of',
	'equiv-fraction',
	'powers',
	'exponent-rules',
	'one-step',
	'two-step',
	'function-eval',
	'slope',
	'mean',
	'proportion'
] as const;
export type GenId = (typeof GEN_IDS)[number];

export interface Generator {
	id: GenId;
	name: string;
	/** Lowest level at which this generator shows up in a sprint. */
	minLevel: Level;
	make: (rng: Rng, level: Level) => Problem;
}

const M = '−'; // display minus
const neg = (n: number) => (n < 0 ? `${M}${-n}` : `${n}`);
const paren = (n: number) => (n < 0 ? `(${neg(n)})` : `${n}`);
const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const sup = (n: number) => `${n}`.replace(/\d/g, (d) => SUP[d]!);
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function p(gen: GenId, prompt: string, ask: string, answer: number, trick: string): Problem {
	return { gen, prompt, ask, answer, trick };
}

export const GENERATORS: Generator[] = [
	{
		id: 'add-sub',
		name: 'Add and subtract',
		minLevel: 1,
		make(rng, level) {
			const a = level === 1 ? int(rng, 12, 49) : level === 2 ? int(rng, 25, 99) : int(rng, 120, 499);
			const b = level === 1 ? int(rng, 3, 9) : level === 2 ? int(rng, 13, 89) : int(rng, 25, 99);
			if (rng() < 0.5) {
				return p('add-sub', `${a} + ${b}`, '=', a + b, 'Round one number to a ten, add, then fix: 47 + 38 = 50 + 38 − 3.');
			}
			const [hi, lo] = a >= b ? [a, b] : [b, a];
			return p('add-sub', `${hi} ${M} ${lo}`, '=', hi - lo, 'Count up from the smaller number to the bigger one.');
		}
	},
	{
		id: 'times-table',
		name: 'Times tables',
		minLevel: 1,
		make(rng, level) {
			const a = level === 1 ? int(rng, 2, 9) : level === 2 ? int(rng, 6, 12) : int(rng, 12, 19);
			const b = level === 3 ? int(rng, 3, 9) : int(rng, 3, 12);
			return p('times-table', `${a} × ${b}`, '=', a * b, 'Split the bigger number: 14 × 7 = 10 × 7 + 4 × 7.');
		}
	},
	{
		id: 'times-shortcut',
		name: 'Times 5, 11, 25',
		minLevel: 2,
		make(rng, level) {
			const kind = pick(rng, level === 2 ? (['5', '11'] as const) : (['5', '11', '25'] as const));
			if (kind === '5') {
				const n = 2 * int(rng, 6, level === 2 ? 30 : 60);
				return p('times-shortcut', `${n} × 5`, '=', n * 5, '× 5 is half of × 10: halve it, then add a zero.');
			}
			if (kind === '11') {
				const n = int(rng, 12, level === 2 ? 45 : 98);
				return p('times-shortcut', `${n} × 11`, '=', n * 11, '× 11: write the two digits and put their sum in the middle (carry if it is 10+).');
			}
			const n = 4 * int(rng, 3, 25);
			return p('times-shortcut', `${n} × 25`, '=', n * 25, '× 25 is × 100 ÷ 4: divide by 4, then add two zeros.');
		}
	},
	{
		id: 'divide',
		name: 'Exact division',
		minLevel: 1,
		make(rng, level) {
			const b = level === 1 ? int(rng, 2, 9) : level === 2 ? int(rng, 6, 12) : int(rng, 12, 25);
			const q = level === 3 ? int(rng, 4, 15) : int(rng, 2, 12);
			return p('divide', `${b * q} ÷ ${b}`, '=', q, 'Turn it around: what times the divisor gives this number?');
		}
	},
	{
		id: 'squares-roots',
		name: 'Squares and roots',
		minLevel: 1,
		make(rng, level) {
			const n = level === 1 ? int(rng, 2, 12) : level === 2 ? int(rng, 11, 20) : pick(rng, [15, 21, 25, 30, 35, 40, 45, 50]);
			if (rng() < 0.5) return p('squares-roots', `${n}${sup(2)}`, '=', n * n, 'Ending in 5: n5² = n × (n+1), then write 25. 35² = 3 × 4 | 25 = 1225.');
			return p('squares-roots', `√${n * n}`, '=', n, 'Know squares to 20 by heart. The last digit narrows the root down to two choices.');
		}
	},
	{
		id: 'negatives',
		name: 'Negative numbers',
		minLevel: 1,
		make(rng, level) {
			const a = int(rng, 2, level === 1 ? 12 : 30) * (rng() < 0.6 ? -1 : 1);
			const b = int(rng, 2, level === 1 ? 12 : 20) * (rng() < 0.5 ? -1 : 1);
			const op = pick(rng, level === 1 ? (['+', '−'] as const) : (['+', '−', '×'] as const));
			if (op === '+') return p('negatives', `${neg(a)} + ${paren(b)}`, '=', a + b, 'Different signs: subtract the sizes and keep the sign of the bigger one.');
			if (op === '−') return p('negatives', `${neg(a)} ${M} ${paren(b)}`, '=', a - b, 'Subtracting a number is adding its opposite: a − (−b) = a + b.');
			return p('negatives', `${neg(a)} × ${paren(b)}`, '=', a * b, 'Same signs give a positive, different signs give a negative.');
		}
	},
	{
		id: 'order-ops',
		name: 'Order of operations',
		minLevel: 1,
		make(rng, level) {
			const a = int(rng, 2, 9);
			const b = int(rng, 2, level === 1 ? 6 : 9);
			const c = int(rng, 2, level === 1 ? 6 : 9);
			const kind = int(rng, 0, 2);
			if (kind === 0) return p('order-ops', `${a} + ${b} × ${c}`, '=', a + b * c, 'Multiply before you add: do b × c first.');
			if (kind === 1) return p('order-ops', `(${a} + ${b}) × ${c}`, '=', (a + b) * c, 'Brackets first, then multiply.');
			const big = b * c + int(rng, 1, 9);
			return p('order-ops', `${big} ${M} ${b} × ${c}`, '=', big - b * c, 'Multiply first, then subtract from the front number.');
		}
	},
	{
		id: 'percent-of',
		name: 'Percent of',
		minLevel: 1,
		make(rng, level) {
			const pct = pick(rng, level === 1 ? [10, 50, 25, 20] : level === 2 ? [5, 15, 30, 40, 75, 60] : [12.5, 35, 45, 120, 150, 2]);
			// Smallest n that makes pct% of n a whole number, then a multiple of it.
			const num = pct * 2; // work in halves so 12.5 stays an integer
			const step = 200 / gcd(num, 200);
			const n = step * int(rng, 1, Math.max(2, Math.floor((level === 1 ? 200 : 400) / step)));
			return p('percent-of', `${pct}% of ${n}`, '=', (num * n) / 200, 'Find 10% (move the decimal) or 1%, then scale: 15% = 10% + 5%.');
		}
	},
	{
		id: 'percent-change',
		name: 'Percent change',
		minLevel: 2,
		make(rng, level) {
			const pct = pick(rng, level === 2 ? [10, 20, 25, 50] : [5, 15, 30, 40, 75]);
			const up = rng() < 0.5;
			const step = 100 / gcd(pct, 100);
			const n = step * int(rng, 1, Math.max(2, Math.floor(400 / step)));
			const ans = (n * (100 + (up ? pct : -pct))) / 100;
			return p(
				'percent-change',
				`${n} ${up ? 'increased' : 'decreased'} by ${pct}%`,
				'=',
				ans,
				up ? `Multiply once: up ${pct}% means × ${(100 + pct) / 100}.` : `Multiply once: down ${pct}% means × ${(100 - pct) / 100}.`
			);
		}
	},
	{
		id: 'fraction-of',
		name: 'Fraction of',
		minLevel: 1,
		make(rng, level) {
			const b = level === 1 ? pick(rng, [2, 3, 4, 5]) : pick(rng, [3, 4, 5, 6, 7, 8, 9, 12]);
			let a = int(rng, 1, b - 1);
			while (gcd(a, b) !== 1) a = int(rng, 1, b - 1);
			const k = int(rng, 2, level === 3 ? 15 : 10);
			return p('fraction-of', `${a}/${b} of ${b * k}`, '=', a * k, 'Divide by the bottom first, then multiply by the top.');
		}
	},
	{
		id: 'equiv-fraction',
		name: 'Equivalent fractions',
		minLevel: 2,
		make(rng, level) {
			const b = int(rng, 3, level === 2 ? 9 : 12);
			let a = int(rng, 1, b - 1);
			while (gcd(a, b) !== 1) a = int(rng, 1, b - 1);
			const k = int(rng, 2, level === 2 ? 6 : 9);
			if (rng() < 0.5) return p('equiv-fraction', `${a}/${b} = ?/${b * k}`, '? =', a * k, 'Find what the bottom was multiplied by; do the same to the top.');
			return p('equiv-fraction', `${a}/${b} = ${a * k}/?`, '? =', b * k, 'Find what the top was multiplied by; do the same to the bottom.');
		}
	},
	{
		id: 'powers',
		name: 'Powers',
		minLevel: 2,
		make(rng, level) {
			const options: [number, number][] = level === 2 ? [[2, 6], [3, 3], [10, 3], [5, 2]] : [[2, 10], [3, 5], [4, 4], [5, 4]];
			const [base, maxExp] = pick(rng, options);
			const e = int(rng, 2, maxExp);
			return p('powers', `${base}${sup(e)}`, '=', base ** e, 'Know the powers of 2 to 2¹⁰ = 1024 and of 3 to 3⁵ = 243.');
		}
	},
	{
		id: 'exponent-rules',
		name: 'Exponent rules',
		minLevel: 2,
		make(rng, level) {
			const a = int(rng, 2, level === 2 ? 6 : 9);
			const b = int(rng, 2, level === 2 ? 5 : 8);
			const kind = int(rng, 0, 2);
			if (kind === 0) return p('exponent-rules', `x${sup(a)} · x${sup(b)} = xⁿ`, 'n =', a + b, 'Multiplying powers of the same base: add the exponents.');
			if (kind === 1) return p('exponent-rules', `(x${sup(a)})${sup(b)} = xⁿ`, 'n =', a * b, 'A power of a power: multiply the exponents.');
			const big = a + b;
			return p('exponent-rules', `x${sup(big)} ÷ x${sup(b)} = xⁿ`, 'n =', a, 'Dividing powers of the same base: subtract the exponents.');
		}
	},
	{
		id: 'one-step',
		name: 'One-step equations',
		minLevel: 1,
		make(rng, level) {
			const x = int(rng, 2, level === 1 ? 12 : 25);
			const a = int(rng, 2, level === 1 ? 9 : 15);
			const kind = int(rng, 0, 3);
			if (kind === 0) return p('one-step', `x + ${a} = ${x + a}`, 'x =', x, 'Undo the + by subtracting it from both sides.');
			if (kind === 1) return p('one-step', `x ${M} ${a} = ${x - a < 0 ? neg(x - a) : x - a}`, 'x =', x, 'Undo the − by adding it to both sides.');
			if (kind === 2) return p('one-step', `${a}x = ${a * x}`, 'x =', x, 'Undo the multiplication: divide both sides by the coefficient.');
			return p('one-step', `x/${a} = ${x}`, 'x =', a * x, 'Undo the division: multiply both sides by the bottom.');
		}
	},
	{
		id: 'two-step',
		name: 'Two-step equations',
		minLevel: 2,
		make(rng, level) {
			const x = int(rng, 2, level === 2 ? 10 : 20) * (level === 3 && rng() < 0.3 ? -1 : 1);
			const a = int(rng, 2, level === 2 ? 6 : 12);
			const b = int(rng, 1, 20);
			if (rng() < 0.5) return p('two-step', `${a}x + ${b} = ${neg(a * x + b)}`, 'x =', x, 'Undo in reverse order: subtract the constant first, then divide.');
			return p('two-step', `${a}x ${M} ${b} = ${neg(a * x - b)}`, 'x =', x, 'Undo in reverse order: add the constant first, then divide.');
		}
	},
	{
		id: 'function-eval',
		name: 'Function values',
		minLevel: 2,
		make(rng, level) {
			const k = int(rng, -5, 6);
			const b = int(rng, -9, 9);
			const bs = b === 0 ? '' : b > 0 ? ` + ${b}` : ` ${M} ${-b}`;
			if (level === 3 && rng() < 0.5) {
				return p('function-eval', `f(x) = x²${bs}`, `f(${neg(k)}) =`, k * k + b, 'Put the input in brackets before squaring: (−3)² = 9, not −9.');
			}
			const a = int(rng, 2, level === 2 ? 5 : 9) * (rng() < 0.3 ? -1 : 1);
			return p('function-eval', `f(x) = ${neg(a)}x${bs}`, `f(${neg(k)}) =`, a * k + b, 'Replace every x with the input, in brackets, then simplify.');
		}
	},
	{
		id: 'slope',
		name: 'Slope',
		minLevel: 2,
		make(rng, level) {
			const m = int(rng, 1, level === 2 ? 5 : 9) * (rng() < 0.4 ? -1 : 1);
			const x1 = int(rng, -5, 5);
			const y1 = int(rng, -9, 9);
			const dx = int(rng, 1, level === 2 ? 4 : 6);
			const x2 = x1 + dx;
			const y2 = y1 + m * dx;
			return p('slope', `Slope through (${neg(x1)}, ${neg(y1)}) and (${neg(x2)}, ${neg(y2)})`, 'm =', m, 'Rise over run: (y₂ − y₁) ÷ (x₂ − x₁). Keep the same order top and bottom.');
		}
	},
	{
		id: 'mean',
		name: 'Averages',
		minLevel: 2,
		make(rng, level) {
			const count = level === 2 ? 3 : int(rng, 4, 5);
			const avg = int(rng, 5, level === 2 ? 30 : 60);
			const nums: number[] = [];
			let sum = 0;
			for (let i = 0; i < count - 1; i++) {
				const v = avg + int(rng, -6, 6);
				nums.push(v);
				sum += v;
			}
			nums.push(avg * count - sum);
			return p('mean', `Mean of ${nums.map(neg).join(', ')}`, '=', avg, 'Guess a middle value and balance the ups and downs around it.');
		}
	},
	{
		id: 'proportion',
		name: 'Proportions',
		minLevel: 2,
		make(rng, level) {
			const a = int(rng, 2, 9);
			let b = int(rng, 2, 12);
			while (b === a) b = int(rng, 2, 12);
			const k = int(rng, 2, level === 2 ? 6 : 12);
			if (rng() < 0.5) return p('proportion', `${a} : ${b} = ${a * k} : ?`, '? =', b * k, 'Find the scale factor between the known pair, then apply it.');
			return p('proportion', `${a} : ${b} = ? : ${b * k}`, '? =', a * k, 'Find the scale factor between the known pair, then apply it.');
		}
	}
];

export const GENERATOR_BY_ID = Object.fromEntries(GENERATORS.map((g) => [g.id, g])) as Record<GenId, Generator>;

/** Difficulty ramps with how many the player has got right this sprint. */
export function levelFor(correct: number): Level {
	if (correct >= 12) return 3;
	if (correct >= 5) return 2;
	return 1;
}

/** Next problem: any generator open at this level, never the same one twice in a row. */
export function nextProblem(rng: Rng, level: Level, last?: GenId): Problem {
	const open = GENERATORS.filter((g) => g.minLevel <= level && g.id !== last);
	return pick(rng, open).make(rng, level);
}

/** Points for one correct answer: 10 at level 1, 15 at 2, 20 at 3, times the combo multiplier. */
export function speedPoints(level: Level, multiplier: number): number {
	return Math.round((5 + 5 * level) * multiplier);
}
