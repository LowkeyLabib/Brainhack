import { resolve } from '$app/paths';
import { difficultyLookup, type DifficultyFor } from '#lib/engine/calibration.ts';

const REFRESH_MS = 15 * 60_000;
const RETRY_MS = 60_000;
let current: DifficultyFor = item => item.difficulty;
let expiresAt = 0;
let pending: Promise<void> | undefined;

export const currentDifficulty = () => current;

export function refreshDifficulty(): Promise<void> {
	if (typeof navigator === 'undefined' || !navigator.onLine || Date.now() < expiresAt) return Promise.resolve();
	if (pending) return pending;
	const base = resolve('/').replace(/\/$/, '');
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 1200);
	pending = fetch(`${base}/api/account?op=calibration`, { credentials: 'omit', signal: controller.signal })
		.then(async response => {
			if (!response.ok) throw new Error('Calibration unavailable');
			const body: unknown = await response.json();
			if (!Array.isArray(body)) throw new Error('Invalid calibration');
			current = difficultyLookup(body);
			expiresAt = Date.now() + REFRESH_MS;
		})
		.catch(() => { expiresAt = Date.now() + RETRY_MS; })
		.finally(() => {
			clearTimeout(timeout);
			pending = undefined;
		});
	return pending;
}
