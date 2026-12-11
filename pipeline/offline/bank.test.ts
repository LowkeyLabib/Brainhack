import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { compileContent } from '../../scripts/lib/compile.ts';
import { offlineBank, questionsPerSkill } from './bank.ts';
import { makeRng } from '../../src/lib/games/rng.ts';
import { pickBoss } from '../../src/lib/games/boss.ts';
import { PUBLISHED_STATUSES, skillFileSchema } from '../../src/lib/content/schema.ts';
import { mockModule } from '../../src/lib/engine/mock.ts';
import type { QuestionItem } from '../../src/lib/content/types.ts';

const path = 'content/taxonomy/sat.yaml';
const taxonomies = [{ path, data: parse(readFileSync(path, 'utf8')) }];

describe('offline question generation', () => {
	it('generates the same complete SAT bank and validates its answers', () => {
		const generated = offlineBank(taxonomies, []);
		expect(offlineBank(taxonomies, [])).toEqual(generated);
		const result = compileContent({ taxonomies, ...generated });
		expect(result.errors).toEqual([]);
		expect(result.warnings).toEqual([]);
		const worlds = result.catalog.exams[0]!.worlds;
		expect(worlds.flatMap(world => world.skills)).toHaveLength(29);
		expect(worlds.flatMap(world => world.skills).every(skill => skill.itemCount >= questionsPerSkill)).toBe(true);
		expect(worlds.reduce((count, world) => count + world.itemCount, 0)).toBe(638);
		const items = result.worlds.flatMap(world => world.items);
		expect(items.every(item => item.verified === 'template')).toBe(true);
		expect(items.filter(item => item.id.startsWith('sat-challenge-') && item.difficulty === 4)).toHaveLength(20);
		expect(items.filter(item => item.id.startsWith('sat-expert-') && item.difficulty === 5)).toHaveLength(38);
		const mathWorlds = new Set(worlds.filter(world => world.section === 'math').map(world => world.id));
		const math = items.filter((item): item is QuestionItem =>
			mathWorlds.has(item.world) && (item.format === 'grid' || item.format === 'mcq'));
		const first = mockModule(math, 22, 'standard', 10, new Set(), 'math');
		const harder = mockModule(math, 22, 'advanced', 11, new Set(first.map(item => item.id)), 'math');
		expect(harder).toHaveLength(22);
		expect(harder.every(item => item.difficulty >= 4)).toBe(true);
		expect(new Set([...first, ...harder].map(item => item.id)).size).toBe(44);
	});

	it('gives each published boss a full selection of challenge questions', () => {
		const all = new Map<string, { skill: string; difficulty: number; id: string }[]>();
		const authored = ['content/sat/math', 'content/sat/rw'].flatMap(dir =>
			readdirSync(dir).filter(file => file.endsWith('.yaml')).map(file => ({
				path: dir + '/' + file, data: parse(readFileSync(dir + '/' + file, 'utf8'))
			}))
		);
		for (const file of [...authored, ...offlineBank(taxonomies, authored).skills]) {
			const skill = skillFileSchema.parse(file.data);
			const pool = all.get(skill.domain) ?? [];
			for (const item of skill.items) {
				if (PUBLISHED_STATUSES.includes(item.meta.status)) pool.push({ skill: skill.skill, difficulty: item.difficulty, id: item.id });
			}
			all.set(skill.domain, pool);
		}
		expect(all.size).toBe(6);
		for (const [domain, pool] of all) {
			const picked = pickBoss(pool, 10, makeRng(10));
			expect(picked, domain).toHaveLength(10);
			expect(picked.every(item => item.difficulty >= 4), domain).toBe(true);
		}
		expect(pickBoss(all.get('vocabulary')!, 10, makeRng(10)).every(item => item.difficulty === 5)).toBe(true);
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
