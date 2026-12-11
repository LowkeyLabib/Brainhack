import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rolldown } from 'rolldown';
import type { WorldData } from '../src/lib/content/types.ts';
import { readingQuestions } from '../src/lib/practice/reading.ts';

const output = resolve('.vercel/output');
if (process.env.VERCEL === '1' && existsSync(resolve(output, 'config.json'))) {
	const target = resolve(output, 'functions/api/account.func');
	mkdirSync(target, { recursive: true });
	const worldDir = resolve('src/lib/generated/worlds');
	const compiled = readdirSync(worldDir).filter(file => file.endsWith('.json')).flatMap(file => {
		const world = JSON.parse(readFileSync(resolve(worldDir, file), 'utf8')) as WorldData;
		return world.items.filter(item => item.format === 'mcq' || item.format === 'grid');
	});
	const bank = [...compiled, ...readingQuestions('sat'), ...readingQuestions('ielts')]
		.map(({ id, rev, format, answer }) => ({ id, rev, format, answer }));
	writeFileSync(resolve(target, 'bank.json'), JSON.stringify(bank));
	const bundle = await rolldown({
		input: 'server/account-function.ts',
		platform: 'node',
		external: /^node:/
	});
	try {
		await bundle.write({ file: resolve(target, 'index.cjs'), format: 'cjs', exports: 'default', codeSplitting: false });
	} finally {
		await bundle.close();
	}
	writeFileSync(resolve(target, '.vc-config.json'), JSON.stringify({
		runtime: 'nodejs24.x',
		handler: 'index.cjs',
		launcherType: 'Nodejs'
	}));
}
