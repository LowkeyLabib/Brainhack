import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit 3: all kit options live in the sveltekit() plugin (there is no svelte.config.js).
export default defineConfig({
	plugins: [
		sveltekit({
			// No options on purpose: adapter-static then auto-detects Vercel (zero-config,
			// output in .vercel/output) and writes plain `build/` everywhere else.
			adapter: adapter(),
			serviceWorker: { register: false }
		})
	],
	test: {
		include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'pipeline/**/*.test.ts', 'server/**/*.test.ts']
	}
});
