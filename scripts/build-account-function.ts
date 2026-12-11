import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { rolldown } from 'rolldown';

const output = resolve('.vercel/output');
if (process.env.VERCEL === '1' && existsSync(resolve(output, 'config.json'))) {
	const target = resolve(output, 'functions/api/account.func');
	mkdirSync(target, { recursive: true });
	const bundle = await rolldown({
		input: 'server/account-function.ts',
		platform: 'node',
		external: /^node:/
	});
	try {
		await bundle.write({ file: resolve(target, 'handler.cjs'), format: 'cjs', inlineDynamicImports: true });
	} finally {
		await bundle.close();
	}
	writeFileSync(resolve(target, 'index.cjs'), "module.exports = require('./handler.cjs').default;\n");
	writeFileSync(resolve(target, '.vc-config.json'), JSON.stringify({
		runtime: 'nodejs24.x',
		handler: 'index.cjs',
		launcherType: 'Nodejs'
	}));
}
