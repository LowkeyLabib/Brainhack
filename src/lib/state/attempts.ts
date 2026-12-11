import { resolve } from '$app/paths';

export const LEAGUE_FLAG = 'brainhack:league-joined';
export const CALIBRATION_FLAG = 'brainhack:share-question-stats';

export function recordOnlineAttempt(id: string, revision: number, answer: string, correct: boolean) {
	if (!navigator.onLine || !answer.trim()) return;
	const base = resolve('/').replace(/\/$/, '');
	try {
		if (localStorage.getItem(LEAGUE_FLAG) === 'yes') send('attempt');
		if (localStorage.getItem(CALIBRATION_FLAG) === 'yes') send('sample');
	} catch {
		// These features are optional when browser storage is unavailable.
	}

	function send(operation: 'attempt' | 'sample') {
		const typed = answer.trim();
		const payload = operation === 'sample'
			? { id, revision, correct, sample: crypto.randomUUID() }
			: { id, revision, answer: /^[A-D]$|^[\d\s.,/+\-−–%]+$/.test(typed) ? typed : '' };
		void fetch(`${base}/api/account?op=${operation}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: operation === 'sample' ? 'omit' : 'same-origin',
			body: JSON.stringify(payload),
			keepalive: true
		}).catch(() => undefined);
	}
}
