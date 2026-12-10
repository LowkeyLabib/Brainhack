<script lang="ts">
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import { catalog } from '#lib/content/load.ts';
	import { DAILY_GOALS, type DailyGoal } from '#lib/engine/streak.ts';
	import { progress, type Theme, type TimerMode } from '#lib/state/progress.svelte.ts';

	let confirmReset = $state(false);

	const goalLabels: Record<DailyGoal, string> = { 50: 'Casual', 100: 'Regular', 200: 'Serious' };
</script>

<svelte:head>
	<title>Settings · Brainhack</title>
</svelte:head>

<TopBar />

<main class="wrap">
	<nav class="crumbs dim"><a href={resolve('/')}>Home</a></nav>
	<h1>Settings</h1>

	<section class="card group">
		<fieldset>
			<legend>Timer</legend>
			{#each [['normal', 'Normal', 'Timer shown; beat it for a +25% speed bonus.'], ['relaxed', 'Relaxed', 'No timer and no speed bonus. Take your time.']] as [value, label, hint] (value)}
				<label class="opt">
					<input
						type="radio"
						name="timer"
						{value}
						checked={progress.data.settings.timerMode === value}
						onchange={() => progress.setSetting('timerMode', value as TimerMode)}
					/>
					<span><strong>{label}</strong><span class="dim small">{hint}</span></span>
				</label>
			{/each}
		</fieldset>
	</section>

	<section class="card group">
		<fieldset>
			<legend>Daily goal</legend>
			{#each DAILY_GOALS as g (g)}
				<label class="opt">
					<input
						type="radio"
						name="goal"
						value={g}
						checked={progress.data.dailyGoal === g}
						onchange={() => progress.setDailyGoal(g)}
					/>
					<span><strong>{goalLabels[g]}</strong><span class="dim small">{g} XP a day</span></span>
				</label>
			{/each}
		</fieldset>
	</section>

	<section class="card group">
		<fieldset>
			<legend>Theme</legend>
			{#each [['dark', 'Neon (dark)'], ['light', 'Daylight'], ['system', 'Match device']] as [value, label] (value)}
				<label class="opt">
					<input
						type="radio"
						name="theme"
						{value}
						checked={progress.data.settings.theme === value}
						onchange={() => progress.setSetting('theme', value as Theme)}
					/>
					<span><strong>{label}</strong></span>
				</label>
			{/each}
		</fieldset>
	</section>

	<section class="card group">
		<h2>Your progress</h2>
		<p class="dim small">
			Saved in this browser only. Clearing site data or using a private window starts you from scratch.
		</p>
		{#if confirmReset}
			<p><strong>Erase all XP, streaks, mastery and review history?</strong> This can't be undone.</p>
			<div class="row">
				<button class="btn btn-ghost" onclick={() => (confirmReset = false)}>Cancel</button>
				<button
					class="btn danger"
					onclick={() => {
						progress.reset();
						confirmReset = false;
					}}>Erase progress</button
				>
			</div>
		{:else}
			<button class="btn btn-ghost" onclick={() => (confirmReset = true)}>Reset progress…</button>
		{/if}
	</section>

	<p class="dim small about">{catalog.exams[0]?.disclaimer} Questions are original and checked automatically: each one is solved blind by AI and must match its answer key. Spot a mistake? A report button is coming soon.</p>
</main>

<style>
	main {
		display: grid;
		gap: 14px;
		padding-bottom: 48px;
	}
	.crumbs {
		font-size: 0.9rem;
	}
	.crumbs a {
		color: inherit;
	}
	h1 {
		font-size: 2rem;
	}
	.group {
		padding: 14px 16px;
	}
	fieldset {
		border: 0;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	legend,
	h2 {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.15rem;
		margin-bottom: 8px;
	}
	.opt {
		display: flex;
		gap: 12px;
		align-items: center;
		min-height: 52px;
		padding: 8px 12px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s;
	}
	.opt:hover {
		border-color: var(--primary-soft);
	}
	.opt:has(input:checked) {
		border-color: var(--primary);
		background: var(--surface-2);
	}
	.opt:has(input:focus-visible) {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}
	.opt input {
		width: 20px;
		height: 20px;
		accent-color: var(--primary);
		flex: none;
	}
	.opt > span {
		display: flex;
		flex-direction: column;
	}
	.small {
		font-size: 0.85rem;
	}
	.row {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}
	.danger {
		--edge: #a8203d;
		background: var(--bad);
		color: #fff;
	}
	.about {
		margin: 0;
	}
</style>
