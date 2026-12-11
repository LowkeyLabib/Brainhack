<script lang="ts">
	import '../app.css';
	import { dev } from '$app/env';
	import { asset, resolve } from '$app/paths';
	import { beforeNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { children } = $props();

	onMount(() => {
		let disconnect: (() => void) | undefined;
		let stopped = false;
		const timer = setTimeout(() => {
			void import('#lib/state/cloud.svelte.ts').then(({ cloud }) => {
				if (!stopped) disconnect = cloud.connect();
			});
		}, 3500);
		return () => {
			stopped = true;
			clearTimeout(timer);
			disconnect?.();
		};
	});

	// A new service worker (a new deploy) waits until the next navigation, then the page
	// reloads into the new version, so a round in progress is never interrupted.
	let waitingWorker: ServiceWorker | null = null;

	onMount(() => {
		progress.init();
		if (dev || !('serviceWorker' in navigator)) return;
		let started = false;
		const defer = setTimeout(register, navigator.serviceWorker.controller ? 0 : 6500);
		const cleanup = () => {
			clearTimeout(defer);
			window.removeEventListener('pointerdown', register);
			window.removeEventListener('keydown', register);
		};
		window.addEventListener('pointerdown', register, { passive: true });
		window.addEventListener('keydown', register);
		return cleanup;

		async function register() {
			if (started) return;
			started = true;
			cleanup();
			const reg = await navigator.serviceWorker.register(`${resolve('/').replace(/\/$/, '')}/service-worker.js`, { type: 'module' }).catch(() => null);
			if (!reg) return;
			const track = (w: ServiceWorker | null) => {
				if (!w) return;
				const check = () => {
					if (w.state === 'installed' && navigator.serviceWorker.controller) waitingWorker = w;
				};
				check();
				w.addEventListener('statechange', check);
			};
			track(reg.waiting);
			track(reg.installing);
			reg.addEventListener('updatefound', () => track(reg.installing));
		}
	});

	beforeNavigate(({ willUnload, to, cancel }) => {
		if (!waitingWorker || willUnload || !to?.url) return;
		cancel();
		const href = to.url.href;
		navigator.serviceWorker.addEventListener('controllerchange', () => location.assign(href), { once: true });
		waitingWorker.postMessage({ type: 'SKIP_WAITING' });
		// Fallback if the worker never takes over.
		setTimeout(() => location.assign(href), 1500);
	});

	// Keep <html data-theme> and data-motion in sync with settings.
	$effect(() => {
		document.documentElement.dataset.theme = progress.data.settings.theme;
	});
	$effect(() => {
		if (progress.data.settings.reducedMotion) document.documentElement.dataset.motion = 'reduce';
		else delete document.documentElement.dataset.motion;
	});
</script>

<svelte:head>
	<link rel="preload" href={asset('fonts/inter-latin-wght.woff2')} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={asset('fonts/bricolage-grotesque-latin-wght.woff2')} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{@render children()}
