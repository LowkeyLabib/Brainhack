import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { games } from '#lib/games/store.svelte.ts';
import { parseImport, progress } from './progress.svelte.ts';
import { CLOUD_STATE_KEY, PROGRESS_SAVED, restoreCloudProgress } from './progress-events.ts';
import { LEAGUE_FLAG } from './attempts.ts';
type Metadata = { account: string; revision: number; dirty: boolean };
type Snapshot = { account: string; revision: number; backup: unknown };
type Pending = { account: string; revision: number; backup: Exclude<ReturnType<typeof parseImport>, { ok: false }> };

function readMetadata(): Metadata | null {
	try {
		const saved = JSON.parse(localStorage.getItem(CLOUD_STATE_KEY) ?? 'null') as Metadata | null;
		return saved && typeof saved.account === 'string' && Number.isSafeInteger(saved.revision)
			&& saved.revision >= 0 && typeof saved.dirty === 'boolean' ? saved : null;
	} catch {
		return null;
	}
}

async function request(operation: string, method = 'GET', body?: unknown) {
	const base = resolve('/').replace(/\/$/, '');
	const result = await fetch(`${base}/api/account?op=${operation}`, {
		method,
		cache: 'no-store',
		headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body)
	});
	const data = await result.json().catch(() => ({}));
	return { status: result.status, data };
}

class CloudProgress {
	account = $state<string | null>(null);
	available = $state<boolean | null>(null);
	status = $state('');
	pending = $state<Pending | null>(null);
	busy = $state(false);
	private active = false;
	private saving = false;
	private checking = false;
	private timer: ReturnType<typeof setTimeout> | undefined;
	private meta: Metadata | null = null;
	private serial = 0;

	connect() {
		if (!browser || this.active) return;
		this.active = true;
		this.meta ??= readMetadata();
		window.addEventListener(PROGRESS_SAVED, this.changed);
		window.addEventListener('online', this.reconnect);
		document.addEventListener('visibilitychange', this.foreground);
		const timer = setInterval(this.foreground, 60_000);
		void this.refresh();
		return () => {
			this.active = false;
			clearInterval(timer);
			clearTimeout(this.timer);
			window.removeEventListener(PROGRESS_SAVED, this.changed);
			window.removeEventListener('online', this.reconnect);
			document.removeEventListener('visibilitychange', this.foreground);
		};
	}

	private foreground = () => {
		if (document.visibilityState === 'visible') void this.refresh();
	};
	private reconnect = () => void this.refresh();

	private changed = () => {
		if (!this.meta) return;
		this.serial += 1;
		this.meta.dirty = true;
		this.remember();
		this.queue();
	};

	private remember() {
		try {
			if (this.meta) localStorage.setItem(CLOUD_STATE_KEY, JSON.stringify(this.meta));
			else localStorage.removeItem(CLOUD_STATE_KEY);
		} catch {
			// Cloud sync can still run in this tab when browser storage is unavailable.
		}
	}

	private queue() {
		clearTimeout(this.timer);
		if (this.account && !this.pending) this.timer = setTimeout(() => void this.upload(), 750);
	}

	private apply(backup: Pending['backup']) {
		restoreCloudProgress(() => {
			progress.replaceWith(backup.progress, backup.extra);
			games.init(true);
		});
	}

	private accept(snapshot: Snapshot) {
		if (this.account !== snapshot.account) this.pending = null;
		this.account = snapshot.account;
		const previous = this.meta?.account === snapshot.account ? this.meta : null;
		this.available = true;
		if (!snapshot.backup) {
			this.meta = { account: snapshot.account, revision: snapshot.revision, dirty: true };
			this.remember();
			this.queue();
			return;
		}

		const backup = parseImport(JSON.stringify(snapshot.backup));
		if (!backup.ok) {
			this.status = 'The cloud save could not be read. This browser’s progress is still saved here.';
			return;
		}
		const local = progress.exportFile();
		const hasGuestProgress = local.progress.xp > 0 || Object.keys(local.progress.items).length > 0 || Object.keys(local.extra).length > 0;
		if ((!previous && hasGuestProgress) || (previous?.dirty && previous.revision !== snapshot.revision)) {
			this.pending = { account: snapshot.account, revision: snapshot.revision, backup };
			this.status = 'This browser and the cloud have different saves.';
			return;
		}
		if (!previous || previous.revision !== snapshot.revision) this.apply(backup);
		this.meta = { account: snapshot.account, revision: snapshot.revision, dirty: previous?.dirty ?? false };
		this.remember();
		if (this.meta.dirty) this.queue();
		else this.status = 'Progress synced.';
	}

	resolveConflict(useCloud: boolean) {
		if (!this.pending) return;
		const pending = this.pending;
		if (useCloud) this.apply(pending.backup);
		this.meta = { account: pending.account, revision: pending.revision, dirty: !useCloud };
		this.pending = null;
		this.remember();
		if (useCloud) this.status = 'Cloud progress loaded.';
		else this.queue();
	}

	async refresh() {
		if (!browser || this.checking || this.busy || this.saving || !navigator.onLine) return;
		this.checking = true;
		this.meta ??= readMetadata();
		const serial = this.serial;
		try {
			const { status, data } = await request('session');
			if (this.busy || serial !== this.serial) return;
			if (status === 200) this.accept(data as Snapshot);
			else if (status === 401) {
				this.account = null;
				this.available = true;
			} else {
				this.available = false;
				this.status = 'Cloud saves are unavailable. Progress is saved on this browser.';
			}
		} catch {
			this.status = 'Offline changes will sync when you reconnect.';
		} finally {
			this.checking = false;
		}
	}

	async authenticate(mode: 'register' | 'login', username: string, password: string) {
		this.busy = true;
		this.status = '';
		try {
			const { status, data } = await request(mode, 'POST', { username, password });
			if (status === 200) this.accept(data as Snapshot);
			else this.status = data.error ?? 'Could not connect. Try again.';
		} catch {
			this.status = 'Could not connect. Try again when you’re online.';
		} finally {
			this.busy = false;
		}
	}

	async upload() {
		if (!this.account || !this.meta?.dirty || this.saving || this.pending) return;
		if (!navigator.onLine) {
			this.status = 'Offline changes will sync when you reconnect.';
			return;
		}
		const meta = this.meta;
		const serial = this.serial;
		let conflict = false;
		this.saving = true;
		this.status = 'Saving progress…';
		try {
			const { status, data } = await request('progress', 'PUT', { revision: meta.revision, backup: progress.exportFile() });
			if (this.meta !== meta) return;
			if (status === 200) {
				meta.revision = data.revision;
				meta.dirty = serial !== this.serial;
				this.remember();
				this.status = 'Progress synced.';
				if (meta.dirty) this.queue();
			} else if (status === 409) {
				conflict = true;
			} else {
				this.status = data.error ?? 'Changes are still saved on this browser.';
			}
		} catch {
			this.status = 'Offline changes will sync when you reconnect.';
		} finally {
			this.saving = false;
		}
		if (conflict) await this.refresh();
	}

	async signOut() {
		this.busy = true;
		try {
			await this.upload();
			const { status, data } = await request('session', 'DELETE');
			if (status !== 200) {
				this.status = data.error ?? 'Could not sign out. Try again.';
				return;
			}
			this.account = null;
			this.pending = null;
			this.meta = null;
			try { localStorage.removeItem(LEAGUE_FLAG); } catch { /* Browser storage is optional. */ }
			this.remember();
			this.status = 'Signed out. Your progress is still saved on this browser.';
		} catch {
			this.status = 'Could not sign out while offline.';
		} finally {
			this.busy = false;
		}
	}
}

export const cloud = new CloudProgress();
