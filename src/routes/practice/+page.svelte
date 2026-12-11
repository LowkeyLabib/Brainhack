<script lang="ts">
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { isPracticeMode, modes } from '#lib/practice/modes.ts';

	const slugs = Object.keys(modes).filter(isPracticeMode);
</script>

<svelte:head><title>Practice · Brainhack</title></svelte:head>

<TopBar />
<main class="wrap practice">
	<h1>More practice</h1>
	{#each slugs as mode (mode)}
		<a class="card option" href={resolve('/practice/[mode]', { mode })}>
			<span class="seal"><Icon name={modes[mode].icon} size={23} /></span>
			<span><strong>{modes[mode].title}</strong><small>{modes[mode].description}</small></span>
			<Icon name="arrow" size={20} />
		</a>
	{/each}
	<a class="card option" href={resolve('/mock')}>
		<span class="seal"><Icon name="timer" size={23} /></span>
		<span><strong>Adaptive SAT mock</strong><small>Try two timed modules in Math or Reading & Writing.</small></span>
		<Icon name="arrow" size={20} />
	</a>
	<a class="card option" href={resolve('/league')}>
		<span class="seal"><Icon name="trophy" size={23} /></span>
		<span><strong>Weekly league</strong><small>See this week’s practice rankings.</small></span>
		<Icon name="arrow" size={20} />
	</a>
</main>
<BottomNav />

<style>
	.practice { display: grid; gap: 12px; }
	.option { padding: 15px; display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; text-decoration: none; border-radius: 18px; color: var(--text); }
	.option:hover { border-color: var(--primary-soft); }
	.seal { background: var(--accent); color: var(--accent-ink); padding: 8px; display: grid; place-items: center; border-radius: 10px; }
	.option small { display: block; color: var(--text-dim); }
</style>
