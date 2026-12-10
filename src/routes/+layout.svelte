<script lang="ts">
	import '../app.css';
	import { asset } from '$app/paths';
	import { onMount } from 'svelte';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { children } = $props();

	onMount(() => progress.init());

	// Keep <html data-theme> in sync with the theme setting.
	$effect(() => {
		const t = progress.data.settings.theme;
		if (t === 'system') delete document.documentElement.dataset.theme;
		else document.documentElement.dataset.theme = t;
	});
</script>

<svelte:head>
	<!-- KaTeX hides math until its fonts load, so fetch the two that nearly every question uses right away. -->
	<link rel="preload" href={asset('katex/fonts/KaTeX_Main-Regular.woff2')} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={asset('katex/fonts/KaTeX_Math-Italic.woff2')} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="stylesheet" href={asset('katex/katex.min.css')} />
</svelte:head>

{@render children()}
