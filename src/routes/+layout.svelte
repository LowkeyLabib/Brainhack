<script lang="ts">
	import '../app.css';
	import { asset } from '$app/paths';
	import { beforeNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { children } = $props();

	// A new service worker (a new deploy) waits until the next navigation, then the page
	// reloads into the new version, so a round in progress is never interrupted.
	let waitingWorker: ServiceWorker | null = null;

	onMount(() => {
		progress.init();
		if (!('serviceWorker' in navigator)) return;
		navigator.serviceWorker.getRegistration().then((reg) => {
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
			reg.addEventListener('updatefound', () => track(reg.installing));
		});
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
	<!-- KaTeX hides math until its fonts load, so fetch the two that nearly every question uses right away. -->
	<link rel="preload" href={asset('katex/fonts/KaTeX_Main-Regular.woff2')} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={asset('katex/fonts/KaTeX_Math-Italic.woff2')} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="stylesheet" href={asset('katex/katex.min.css')} />
</svelte:head>

{@render children()}
