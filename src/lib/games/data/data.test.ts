// Automatic checks for the hand-written mini-game content.
import { describe, expect, it } from 'vitest';
import { LEGACY_MATCH_BOARDS, MATCH_BOARDS } from './match.ts';
import { SPOT_ITEMS, SPOT_RULES } from './spot.ts';

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

describe('match boards', () => {
	it('has 60 boards with unique ids and keeps the original challenge pool intact', () => {
		expect(MATCH_BOARDS).toHaveLength(60);
		expect(LEGACY_MATCH_BOARDS).toHaveLength(30);
		expect(MATCH_BOARDS.slice(0, 30)).toEqual(LEGACY_MATCH_BOARDS);
		expect(new Set(MATCH_BOARDS.map((b) => b.id)).size).toBe(MATCH_BOARDS.length);
	});

	it('has exactly 4 non-empty, trimmed pairs per board', () => {
		for (const b of MATCH_BOARDS) {
			expect(b.pairs, b.id).toHaveLength(4);
			for (const p of b.pairs) {
				expect(p.term.trim(), b.id).toBe(p.term);
				expect(p.meaning.trim(), b.id).toBe(p.meaning);
				expect(p.term.length, b.id).toBeGreaterThan(1);
				expect(p.meaning.length, b.id).toBeGreaterThan(3);
				// Short enough to fit a phone-width tile.
				expect(p.meaning.length, `${b.id}: ${p.meaning}`).toBeLessThanOrEqual(36);
				// A meaning must not give its word away.
				expect(norm(p.meaning).includes(norm(p.term)), `${b.id}: ${p.term}`).toBe(false);
			}
		}
	});

	it('never repeats a word anywhere, or a meaning within a board', () => {
		const terms = MATCH_BOARDS.flatMap((b) => b.pairs.map((p) => norm(p.term)));
		const dupes = terms.filter((t, i) => terms.indexOf(t) !== i);
		expect(dupes).toEqual([]);
		for (const b of MATCH_BOARDS) {
			expect(new Set(b.pairs.map((p) => norm(p.meaning))).size, b.id).toBe(4);
		}
		const meanings = MATCH_BOARDS.flatMap((b) => b.pairs.map((p) => norm(p.meaning)));
		expect(meanings.filter((m, i) => meanings.indexOf(m) !== i)).toEqual([]);
	});
});

describe('spot the error items', () => {
	it('has at least 40 items with unique ids and unique sentences', () => {
		expect(SPOT_ITEMS.length).toBeGreaterThanOrEqual(40);
		expect(new Set(SPOT_ITEMS.map((s) => s.id)).size).toBe(SPOT_ITEMS.length);
		const sentences = SPOT_ITEMS.map((s) => norm(s.segments.join(' ')));
		expect(sentences.filter((x, i) => sentences.indexOf(x) !== i)).toEqual([]);
	});

	it('has 3–5 non-empty, trimmed segments that form one sentence', () => {
		for (const it of SPOT_ITEMS) {
			expect(it.segments.length, it.id).toBeGreaterThanOrEqual(3);
			expect(it.segments.length, it.id).toBeLessThanOrEqual(5);
			for (const seg of it.segments) {
				expect(seg.trim(), it.id).toBe(seg);
				expect(seg.length, it.id).toBeGreaterThan(0);
				expect(seg, it.id).not.toMatch(/\s{2}/);
			}
			const sentence = it.segments.join(' ');
			expect(sentence, it.id).toMatch(/^[A-Z]/);
			expect(sentence, it.id).toMatch(/[.?!]$/);
		}
	});

	it('has exactly one error segment, with a fix that differs from it', () => {
		for (const it of SPOT_ITEMS) {
			expect(Number.isInteger(it.errorIndex), it.id).toBe(true);
			expect(it.errorIndex, it.id).toBeGreaterThanOrEqual(0);
			expect(it.errorIndex, it.id).toBeLessThan(it.segments.length);
			expect(it.fix.trim(), it.id).toBe(it.fix);
			expect(it.fix.length, it.id).toBeGreaterThan(0);
			expect(it.fix, it.id).not.toBe(it.segments[it.errorIndex]);
			// The fixed sentence differs from the original in that one segment only.
			const fixed = it.segments.map((seg, i) => (i === it.errorIndex ? it.fix : seg));
			const changed = fixed.filter((seg, i) => seg !== it.segments[i]);
			expect(changed, it.id).toHaveLength(1);
			// The last segment keeps its end punctuation after the fix.
			expect(fixed.join(' '), it.id).toMatch(/[.?!]$/);
		}
	});

	it('explains every item with a known rule', () => {
		for (const it of SPOT_ITEMS) {
			expect(SPOT_RULES[it.rule], it.id).toBeDefined();
			expect(it.why.length, it.id).toBeGreaterThan(15);
		}
	});

	it('covers agreement, punctuation, modifiers, tense and pronouns', () => {
		const used = new Set(SPOT_ITEMS.map((s) => s.rule));
		for (const r of ['subject-verb', 'pronoun-agreement', 'pronoun-case', 'verb-tense', 'modifier', 'run-on', 'semicolon', 'colon', 'apostrophe', 'comma']) {
			expect(used.has(r as never), r).toBe(true);
		}
	});
});
