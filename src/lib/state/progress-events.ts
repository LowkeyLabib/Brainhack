export const PROGRESS_SAVED = 'brainhack:progress-saved';
export const CLOUD_STATE_KEY = 'brainhack:cloud-state';
let restoring = false;

export function restoreCloudProgress(restore: () => void) {
	restoring = true;
	try {
		restore();
	} finally {
		restoring = false;
	}
}

export function announceProgressSave() {
	if (restoring) return;
	try {
		const saved = JSON.parse(localStorage.getItem(CLOUD_STATE_KEY) ?? 'null');
		if (typeof saved?.account === 'string' && saved.dirty !== true) {
			localStorage.setItem(CLOUD_STATE_KEY, JSON.stringify({ ...saved, dirty: true }));
		}
	} catch {
		// The in-memory change event still works if storage is blocked.
	}
	window.dispatchEvent(new Event(PROGRESS_SAVED));
}
