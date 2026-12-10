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
	<link rel="stylesheet" href={asset('katex/katex.min.css')} />
</svelte:head>

{@render children()}
