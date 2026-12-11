import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { compileContent } from '../../scripts/lib/compile.ts';
import { offlineBank, questionsPerSkill } from './bank.ts';

const path = 'content/taxonomy/sat.yaml';
const taxonomies = [{ path, data: parse(readFileSync(path, 'utf8')) }];

describe('offline question generation', () => {
	it('generates the same complete SAT bank and validates its answers', () => {
		const generated = offlineBank(taxonomies, []);
		expect(offlineBank(taxonomies, [])).toEqual(generated);
		const result = compileContent({ taxonomies, ...generated });
		expect(result.errors).toEqual([]);
		expect(result.warnings).toEqual([]);
		const skills = result.catalog.exams[0]!.worlds.flatMap(world => world.skills);
		expect(skills).toHaveLength(29);
		expect(skills.every(skill => skill.itemCount === questionsPerSkill)).toBe(true);
		expect(result.worlds.flatMap(world => world.items).every(item => item.verified === 'template')).toBe(true);
	});

	it('counts original authored items toward the target and skips matching stems', () => {
		const missing = offlineBank(taxonomies, []).skills[0]!;
		const first = missing.data.items[0]!;
		const authored = { ...first, id: 'sat-fixture-0001', meta: { ...first.meta, status: 'human-verified' } };
		const replacement = offlineBank(taxonomies, [{ ...missing, data: { ...missing.data, items: [authored] } }]);
		expect(replacement.skills[0]!.data.items).toEqual(missing.data.items.slice(1));
		expect(replacement.skipped.get(missing.data.skill)).toBe(1);
	});
});
