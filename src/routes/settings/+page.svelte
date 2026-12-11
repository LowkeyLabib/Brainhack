<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import ShareQuestionStats from '#lib/components/ShareQuestionStats.svelte';
	import { catalog } from '#lib/content/load.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { avatars, themes, type Avatar, type Theme } from '#lib/engine/cosmetics.ts';
	import { dayKey } from '#lib/engine/dates.ts';
	import { levelFromXp } from '#lib/engine/levels.ts';
	import { DAILY_GOALS, type DailyGoal } from '#lib/engine/streak.ts';
	import { games } from '#lib/games/store.svelte.ts';
	import { playFeedback } from '#lib/state/feedback-audio.ts';
	import {
		cleanGoalScore,
		GOAL_SCORE_MAX,
		GOAL_SCORE_MIN,
		parseImport,
		progress,
		type Progress,
		type TimerMode
	} from '#lib/state/progress.svelte.ts';

	let confirmReset = $state(false);

	// Export / import
	let fileInput = $state<HTMLInputElement>();
	let pending = $state<{ progress: Progress; extra: Record<string, string>; name: string } | null>(null);
	let importError = $state('');
	let status = $state('');
	let confirmBtn = $state<HTMLButtonElement>();
	let importBtn = $state<HTMLButtonElement>();

	function summary(p: Progress) {
		const skills = Object.values(p.skills).filter((s) => s.attempts > 0).length;
		return [
			`Level ${levelFromXp(p.xp)}`,
			`${p.xp.toLocaleString()} XP`,
			`${p.streak.count}-day streak`,
			`${skills} skill${skills === 1 ? '' : 's'} practised`,
			`${p.cards.length} card${p.cards.length === 1 ? '' : 's'}`
		].join(' · ');
	}

	function exportProgress() {
		const blob = new Blob([JSON.stringify(progress.exportFile(), null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `brainhack-progress-${dayKey()}.json`;
		document.body.append(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
		status = 'Progress file downloaded.';
	}

	async function pickFile(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		importError = '';
		status = '';
		if (!file) return;
		if (file.size > 5_000_000) {
			importError = 'That file is too big to be a Brainhack progress export.';
			return;
		}
		const r = parseImport(await file.text());
		if (!r.ok) {
			importError = r.error;
			return;
		}
		pending = { progress: r.progress, extra: r.extra, name: file.name };
		await tick();
		confirmBtn?.focus();
	}

	function applyImport() {
		if (!pending) return;
		progress.replaceWith(pending.progress, pending.extra);
		games.init(true);
		pending = null;
		status = 'Progress imported. Welcome back!';
		importBtn?.focus();
	}

	// Test date & goal score
	let scoreDraft = $state('');
	$effect(() => {
		scoreDraft = progress.data.profile.goalScore?.toString() ?? '';
	});
	function saveScore() {
		const n = cleanGoalScore(scoreDraft.trim() === '' ? NaN : Number(scoreDraft));
		progress.setProfile({ goalScore: n });
		scoreDraft = n?.toString() ?? '';
	}

	const goalLabels: Record<DailyGoal, string> = { 50: 'Casual', 100: 'Regular', 200: 'Serious' };
</script>

<svelte:head>
	<title>Settings · Brainhack</title>
</svelte:head>

<TopBar />
<div class="wrap"><a class="chip" href={resolve('/account')}><Icon name="user" size={17} /> Account and cloud saves</a></div>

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
		<h2>Your test</h2>
		<div class="fields">
			<label class="field">
				<span>Test date</span>
				<input
					type="date"
					value={progress.data.profile.testDate ?? ''}
					onchange={(e) => progress.setProfile({ testDate: e.currentTarget.value || null })}
				/>
			</label>
			<label class="field">
				<span>Goal score <span class="dim small">({GOAL_SCORE_MIN}–{GOAL_SCORE_MAX})</span></span>
				<input
					type="number"
					inputmode="numeric"
					min={GOAL_SCORE_MIN}
					max={GOAL_SCORE_MAX}
					step="10"
					placeholder="Not set"
					bind:value={scoreDraft}
					onchange={saveScore}
				/>
			</label>
		</div>
		<p class="dim small">Leave either blank if you haven’t decided yet.</p>
	</section>

	<section class="card group">
		<fieldset>
			<legend>Theme</legend>
			{#each Object.keys(themes) as value (value)}
				{@const theme = value as Theme}
				{@const locked = progress.level < themes[theme].level}
				<label class="opt">
					<input
						type="radio"
						name="theme"
						{value}
						checked={progress.data.settings.theme === theme}
						disabled={locked}
						onchange={() => progress.setSetting('theme', theme)}
					/>
					<span><strong>{themes[theme].label}</strong>{#if locked}<span class="dim small">Unlocks at level {themes[theme].level}</span>{/if}</span>
				</label>
			{/each}
		</fieldset>
	</section>

	<section class="card group">
		<fieldset>
			<legend>Avatar</legend>
			{#each Object.keys(avatars) as value (value)}
				{@const avatar = value as Avatar}
				{@const locked = progress.level < avatars[avatar].level}
				<label class="opt">
					<input type="radio" name="avatar" {value} disabled={locked}
						checked={progress.data.settings.avatar === avatar}
						onchange={() => progress.setSetting('avatar', avatar)} />
					<Icon name={avatar} size={18} />
					<span><strong>{avatars[avatar].label}</strong>{#if locked}<span class="dim small">Unlocks at level {avatars[avatar].level}</span>{/if}</span>
				</label>
			{/each}
		</fieldset>
	</section>

	<section class="card group">
		<h2>Sound</h2>
		<label class="opt toggle">
			<input type="checkbox" role="switch" checked={progress.data.settings.sound}
				onchange={(event) => {
					const enabled = event.currentTarget.checked;
					progress.setSetting('sound', enabled);
					if (enabled) playFeedback(true);
				}} />
			<span><strong>Answer sounds</strong><span class="dim small">Play a short sound for correct and missed answers.</span></span>
		</label>
	</section>

	<section class="card group">
		<h2>Motion</h2>
		<label class="opt toggle">
			<input
				type="checkbox"
				role="switch"
				checked={progress.data.settings.reducedMotion}
				onchange={(e) => progress.setSetting('reducedMotion', e.currentTarget.checked)}
			/>
			<span
				><strong>Reduce motion</strong><span class="dim small"
					>Turns off bounces, shakes and confetti, even if your device doesn’t ask for it.</span
				></span
			>
		</label>
	</section>

	<section class="card group">
		<h2>Your progress</h2>
		<p class="dim small">
			Guest progress is saved in this browser. <a href={resolve('/account')}>Sign in</a> to sync across devices,
			or download a backup you can import later.
		</p>
		<div class="row">
			<button class="btn btn-primary" onclick={exportProgress}><Icon name="download" size={18} /> Download backup</button>
			<button class="btn btn-ghost" bind:this={importBtn} onclick={() => fileInput?.click()}
				><Icon name="upload" size={18} /> Import backup…</button
			>
			<input
				bind:this={fileInput}
				class="sr-only"
				type="file"
				accept="application/json,.json"
				tabindex="-1"
				aria-hidden="true"
				onchange={pickFile}
			/>
		</div>
		{#if importError}<p class="msg bad" role="alert"><Icon name="warn" size={16} /> {importError}</p>{/if}
		{#if pending}
			<div class="confirm" role="group" aria-labelledby="import-title">
				<p id="import-title"><strong>Replace your progress with “{pending.name}”?</strong></p>
				<dl>
					<dt>Now</dt>
					<dd>{summary(progress.data)}</dd>
					<dt>From file</dt>
					<dd>{summary(pending.progress)}</dd>
				</dl>
				<p class="small">
					Everything in this browser (XP, streak, mastery, review history, cards, reported questions and settings) is
					replaced by the file. This can’t be undone, so download a backup first if you might want it back.
				</p>
				<div class="row">
					<button
						class="btn btn-ghost"
						onclick={() => {
							pending = null;
							importBtn?.focus();
						}}>Cancel</button
					>
					<button class="btn btn-accent" bind:this={confirmBtn} onclick={applyImport}>Replace progress</button>
				</div>
			</div>
		{/if}
		<p class="sr-only" role="status">{status}</p>
		{#if status}<p class="msg good" aria-hidden="true"><Icon name="check" size={16} stroke={3} /> {status}</p>{/if}
		{#if progress.data.hidden.length}
			<p class="small">
				You’ve reported {progress.data.hidden.length} question{progress.data.hidden.length === 1 ? '' : 's'}, so
				{progress.data.hidden.length === 1 ? 'it’s' : 'they’re'} left out of your rounds.
				<button class="linkish" onclick={() => progress.unhideAll()}>Bring them back</button>
			</p>
		{/if}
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

	<ShareQuestionStats />
	<p class="dim small about">{catalog.exams[0]?.disclaimer} Questions are original and checked automatically. Spot a mistake? Tap “Report question” under it and it won’t come up for you again.</p>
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
	.opt:has(input:disabled) {
		cursor: default;
		color: var(--text-dim);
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
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 12px;
	}
	.field {
		display: grid;
		gap: 6px;
		font-weight: 700;
	}
	.field input {
		font: inherit;
		font-weight: 700;
		min-height: 48px;
		padding: 6px 12px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--bg);
		color: var(--text);
		width: 100%;
	}
	.field input:focus-visible {
		border-color: var(--primary);
		outline-offset: 2px;
	}
	.group > p {
		margin: 8px 0 0;
	}
	.group > h2 + p {
		margin: 0 0 12px;
	}
	.msg {
		display: flex;
		align-items: center;
		gap: 8px;
		font-weight: 700;
	}
	.msg.bad {
		color: var(--bad);
	}
	.msg.good {
		color: var(--good);
	}
	.confirm {
		margin-top: 12px;
		padding: 14px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--warn);
		background: var(--warn-bg);
		animation: bh-rise 0.3s ease;
	}
	.confirm p {
		margin: 0 0 8px;
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 12px;
		margin: 0 0 10px;
		font-size: 0.92rem;
	}
	dt {
		font-weight: 800;
	}
	dd {
		margin: 0;
	}
	.linkish {
		background: none;
		border: 0;
		padding: 0;
		color: var(--primary-soft);
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
		min-height: 32px;
	}
	.danger {
		--edge: #a8203d;
		background: var(--bad);
		color: var(--on-bad);
	}
	.about {
		margin: 0;
	}
</style>
