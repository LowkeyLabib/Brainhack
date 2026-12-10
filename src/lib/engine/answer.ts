// Answer checking for student-produced (grid-in) responses.
// Shared by the app and by the content build (to validate `accept` lists).

/** Parse "7/2", "-3.5", ".5", "1,200" into a number. Returns null if not numeric. */
export function parseNumeric(raw: string): number | null {
	const s = raw.trim().replace(/\s+/g, '').replace(/,/g, '').replace(/[−–]/g, '-');
	if (s === '') return null;
	const frac = /^(-?)(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s);
	if (frac) {
		const den = Number(frac[3]);
		if (den === 0) return null;
		const val = Number(frac[2]) / den;
		return frac[1] === '-' ? -val : val;
	}
	if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
	return null;
}

const EPS = 1e-6;

/**
 * A grid answer is correct if it matches an accepted form exactly (after trimming),
 * or is numerically equal to the answer value. Like the real SAT, equivalent forms
 * such as 3.5 and 7/2 are both accepted.
 */
export function isGridCorrect(input: string, answer: { value: string; accept: string[] }): boolean {
	const norm = (x: string) => x.trim().replace(/\s+/g, '').replace(/[−–]/g, '-');
	const given = norm(input);
	if (given === '') return false;
	if (answer.accept.some((a) => norm(a) === given)) return true;
	const target = parseNumeric(answer.value);
	const got = parseNumeric(given);
	if (target === null || got === null) return false;
	return Math.abs(target - got) < EPS * Math.max(1, Math.abs(target));
}
