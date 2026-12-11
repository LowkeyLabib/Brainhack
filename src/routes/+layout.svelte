<script lang="ts">
	import '../app.css';
	import { dev } from '$app/env';
	import { asset, resolve } from '$app/paths';
	import { beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { availableTheme } from '#lib/engine/cosmetics.ts';
	import { watchAppUpdates } from '#lib/state/app-updates.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { children } = $props();
	let updates: ReturnType<typeof watchAppUpdates> | undefined;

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

	onMount(() => {
		progress.init();
		if (dev || !('serviceWorker' in navigator)) return;
		const url = `${resolve('/').replace(/\/$/, '')}/service-worker.js`;
		updates = watchAppUpdates(url, () =>
			/^\/(?:play|daily|review|boss|start|mock|practice\/[^/]+|games\/[^/]+)(?:\/|$)/.test(page.route.id ?? '')
		);
		return updates.dispose;
	});

	beforeNavigate(({ willUnload, to, cancel }) => {
		if (!willUnload && to?.url && updates?.navigate(to.url.href)) cancel();
	});

	$effect(() => {
		document.documentElement.dataset.theme = availableTheme(progress.data.settings.theme, progress.level);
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
