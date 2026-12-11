const CHECK_MS = 60_000;
const FIRST_INSTALL_DELAY = 6500;
const CACHE_UPDATE_MESSAGE = { type: 'SKIP_WAITING' };

export function watchAppUpdates(url: string, isSession: () => boolean) {
	const workers = navigator.serviceWorker;
	let controller = workers.controller;
	let registration: ServiceWorkerRegistration | null = null;
	let waiting: ServiceWorker | null = null;
	let stale = false;
	let nextUrl: string | null = null;
	let fallback: ReturnType<typeof setTimeout> | undefined;
	let lastCheck = -Infinity;
	let disposed = false;

	function navigate(href: string): boolean {
		if (stale) {
			location.assign(href);
			return true;
		}
		if (!controller || waiting?.state !== 'installed') return false;
		nextUrl = href;
		waiting.postMessage(CACHE_UPDATE_MESSAGE);
		clearTimeout(fallback);
		fallback = setTimeout(() => location.assign(href), 3000);
		return true;
	}

	function refreshIfSafe() {
		if (!isSession() && document.visibilityState === 'visible' && !nextUrl) navigate(location.href);
	}

	function controllerChanged() {
		const previous = controller;
		controller = workers.controller;
		if (!controller || !previous || previous === controller) return;
		stale = true;
		if (nextUrl) {
			clearTimeout(fallback);
			location.assign(nextUrl);
		} else {
			refreshIfSafe();
		}
	}

	function check() {
		if (document.visibilityState !== 'visible' || !navigator.onLine) return;
		refreshIfSafe();
		if (!registration || performance.now() - lastCheck < CHECK_MS) return;
		lastCheck = performance.now();
		void registration.update().catch(() => undefined);
	}

	function track(worker: ServiceWorker | null) {
		if (!worker) return;
		const installed = () => {
			if (disposed || worker.state !== 'installed' || !controller) return;
			waiting = worker;
			refreshIfSafe();
		};
		worker.addEventListener('statechange', installed);
		installed();
	}

	function foundUpdate() {
		track(registration?.installing ?? null);
	}

	async function register() {
		removeStartListeners();
		registration = await workers.register(url, { type: 'module', updateViaCache: 'none' }).catch(() => null);
		if (!registration || disposed) return;
		registration.addEventListener('updatefound', foundUpdate);
		track(registration.waiting);
		foundUpdate();
		check();
	}

	function removeStartListeners() {
		clearTimeout(startTimer);
		window.removeEventListener('pointerdown', register);
		window.removeEventListener('keydown', register);
	}

	const startTimer = setTimeout(register, controller ? 0 : FIRST_INSTALL_DELAY);
	const checkTimer = setInterval(check, CHECK_MS);
	window.addEventListener('pointerdown', register, { passive: true });
	window.addEventListener('keydown', register);
	window.addEventListener('online', check);
	document.addEventListener('visibilitychange', check);
	workers.addEventListener('controllerchange', controllerChanged);

	return {
		navigate,
		dispose() {
			disposed = true;
			removeStartListeners();
			clearTimeout(fallback);
			clearInterval(checkTimer);
			window.removeEventListener('online', check);
			document.removeEventListener('visibilitychange', check);
			workers.removeEventListener('controllerchange', controllerChanged);
			registration?.removeEventListener('updatefound', foundUpdate);
		}
	};
}
