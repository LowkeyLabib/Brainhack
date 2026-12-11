<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MathStyles from '#lib/components/MathStyles.svelte';
	import { allWorlds, isQuestion, loadWorld } from '#lib/content/load.ts';
	import type { ChoiceId, QuestionItem } from '#lib/content/types.ts';
	import { isGridCorrect } from '#lib/engine/answer.ts';
	import { dayKey, daysBetween } from '#lib/engine/dates.ts';
	import { pickPlacement, placementRatings, PLACEMENT_SIZE, type PlacementAnswer } from '#lib/engine/placement.ts';
	import { DAILY_GOALS, type DailyGoal } from '#lib/engine/streak.ts';
	import { GOAL_SCORE_MAX, GOAL_SCORE_MIN, progress } from '#lib/state/progress.svelte.ts';

	type Step = 'date' | 'score' | 'daily' | 'intro' | 'quiz' | 'done';
	const DOTS: Step[] = ['date', 'score', 'daily', 'intro', 'done'];

	let step = $state<Step>('date');
	let heading = $state<HTMLElement>();
	let next = '/';

	// Step 1–3 answers (saved as the player goes).
	let testDate = $state('');
	let noDate = $state(false);
	let goalScore = $state(1200);
	let noScore = $state(false);
	let dailyGoal = $state<DailyGoal>(100);

	const today = dayKey();
	const daysLeft = $derived(testDate && !noDate ? daysBetween(today, testDate) : null);

	// Placement quiz.
	let quiz = $state<{ key: string; item: QuestionItem }[]>([]);
	let qi = $state(0);
	let selected = $state<ChoiceId | null>(null);
	let gridInput = $state('');
	let answers = $state<PlacementAnswer[]>([]);
	let loadingQuiz = $state(false);
	let quizError = $state('');
	let announce = $state('');
	let gridEl = $state<HTMLInputElement>();
	let ratings = $state<Record<string, number>>({});

	const cur = $derived(quiz[qi]);
	const canLock = $derived(!!cur && (cur.item.format === 'mcq' ? selected !== null : gridInput.trim() !== ''));
	const skillNames = new Map(allWorlds().flatMap((w) => w.skills.map((s) => [s.id, { skill: s.name, world: w.name }])));

	const GOAL_LABELS: Record<DailyGoal, [string, string]> = {
		50: ['Casual', 'About 5 minutes a day'],
		100: ['Regular', 'About 10 minutes a day'],
		200: ['Serious', 'About 20 minutes a day']
	};

	onMount(() => {
		progress.init();
		const n = new URLSearchParams(location.search).get('next');
		// Only same-site paths.
		if (n && n.startsWith('/') && !n.startsWith('//')) next = n;
		const p = progress.data.profile;
		if (p.testDate) testDate = p.testDate;
		if (p.goalScore) goalScore = p.goalScore;
		dailyGoal = progress.data.dailyGoal;
		heading?.focus();
	});

	async function go(s: Step) {
		step = s;
		await tick();
		window.scrollTo({ top: 0 });
		focusStep();
	}

	/** Grid-in questions focus the answer box (like a round); everything else focuses the heading. */
	function focusStep() {
		if (step === 'quiz' && quiz[qi]?.item.format === 'grid' && gridEl) gridEl.focus();
		else heading?.focus();
	}

	function saveDate() {
		progress.setProfile({ testDate: noDate || !testDate ? null : testDate });
		go('score');
	}

	function saveScore() {
		progress.setProfile({ goalScore: noScore ? null : goalScore });
		go('daily');
	}

	function saveDaily() {
		progress.setDailyGoal(dailyGoal);
		go('intro');
	}

	async function startQuiz() {
		loadingQuiz = true;
		quizError = '';
		try {
			const worlds = allWorlds().filter((w) => w.itemCount > 0);
			const data = await Promise.all(worlds.map((w) => loadWorld(w.id)));
			const bySkill = new Map<string, QuestionItem[]>();
			for (const d of data) {
				for (const it of d.items) {
					if (!isQuestion(it) || progress.isHidden(it.id)) continue;
					const key = `${it.exam}/${it.skill}`;
					bySkill.set(key, [...(bySkill.get(key) ?? []), it]);
				}
			}
			quiz = pickPlacement([...bySkill].map(([key, items]) => ({ key, items })), PLACEMENT_SIZE);
			if (!quiz.length) throw new Error('no questions');
			qi = 0;
			answers = [];
			resetAnswer();
			await go('quiz');
		} catch {
			quizError = 'Couldn’t load the placement questions. Check your connection, or skip this step.';
		} finally {
			loadingQuiz = false;
		}
	}

	function resetAnswer() {
		selected = null;
		gridInput = '';
	}

	function lockIn(skip = false) {
		if (!cur || (!skip && !canLock)) return;
		const it = cur.item;
		const correct = !skip && (it.format === 'mcq' ? selected === it.answer : isGridCorrect(gridInput, it.answer));
		answers.push({ key: cur.key, difficulty: it.difficulty, correct });
		if (qi + 1 >= quiz.length) return finishQuiz();
		qi += 1;
		announce = `Question ${qi + 1} of ${quiz.length}.`;
		resetAnswer();
		tick().then(focusStep);
	}

	function finishQuiz() {
		ratings = placementRatings(answers);
		progress.applyPlacement(ratings);
		announce = '';
		go('done');
	}

	function finish() {
		progress.completeOnboarding();
		goto(next, { replaceState: true });
	}

	function label(r: number) {
		if (r >= 1100) return { text: 'Strong start', tone: 'hi' };
		if (r >= 1000) return { text: 'Solid', tone: 'mid' };
		if (r >= 920) return { text: 'Warming up', tone: 'mid' };
		return { text: 'Fresh start', tone: 'lo' };
	}

	function onKey(e: KeyboardEvent) {
		if (step !== 'quiz' || !cur || e.metaKey || e.ctrlKey || e.altKey) return;
		const inText = e.target instanceof HTMLInputElement && e.target.type === 'text';
		if (cur.item.format === 'mcq' && !inText) {
			const map: Record<string, ChoiceId> = { A: 'A', B: 'B', C: 'C', D: 'D', '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
			const k = map[e.key.toUpperCase()];
			if (k) {
				selected = k;
				e.preventDefault();
				return;
			}
		}
		if (e.key === 'Enter' && canLock && !(e.target instanceof HTMLButtonElement)) {
			e.preventDefault();
			lockIn();
		}
	}
</script>

<svelte:head>
	<title>Welcome · Brainhack</title>
</svelte:head>

<svelte:window onkeydown={onKey} />

<div class="sr-only" aria-live="polite">{announce}</div>

<header class="top wrap">
	<span class="brand">
		<span class="logo" aria-hidden="true"><Icon name="bolt" size={18} /></span>
		<span class="word">Brainhack</span>
	</span>
	{#if step !== 'done'}
		<button class="skip" onclick={finish}>Skip setup <Icon name="arrow" size={16} /></button>
	{/if}
</header>

<main class="wrap onboard">
	{#if step === 'date'}
		<a class="chip" href={`${resolve('/account')}?mode=login`}>Already playing? Sign in</a>
	{/if}
	{#if step !== 'quiz'}
		<ol class="dots" aria-label="Setup progress">
			{#each DOTS as d, i (d)}
				{@const at = DOTS.indexOf(step)}
				<li class:done={i < at} class:on={i === at}>
					<span class="sr-only">Step {i + 1} of {DOTS.length}{i === at ? ' (current)' : i < at ? ' (done)' : ''}</span>
				</li>
			{/each}
		</ol>
	{/if}

	{#key step}
		<section class="step">
			{#if step === 'date'}
				<div class="mascot" aria-hidden="true"><Icon name="bolt" size={54} /></div>
				<h1 tabindex="-1" bind:this={heading}>Hey! When’s your SAT?</h1>
				<p class="lead dim">We’ll pace your practice to fit. You can change this any time in Settings.</p>
				<div class="field card">
					<label for="test-date">Test date</label>
					<input
						id="test-date"
						type="date"
						min={today}
						bind:value={testDate}
						disabled={noDate}
						oninput={() => (noDate = false)}
					/>
					{#if daysLeft !== null && daysLeft >= 0}
						<p class="hint" aria-live="polite"><Icon name="flame" size={15} /> {daysLeft === 0 ? 'That’s today. Good luck!' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} to go.`}</p>
					{/if}
					<label class="check">
						<input type="checkbox" bind:checked={noDate} />
						<span>I haven’t booked it yet</span>
					</label>
				</div>
				<button class="btn btn-accent btn-block" onclick={saveDate} disabled={!noDate && !testDate}>
					Continue <Icon name="arrow" size={18} />
				</button>
			{:else if step === 'score'}
				<h1 tabindex="-1" bind:this={heading}>What score are you aiming for?</h1>
				<p class="lead dim">Total SAT score, from {GOAL_SCORE_MIN} to {GOAL_SCORE_MAX}.</p>
				<div class="field card score-card">
					<output class="score" class:muted={noScore} for="goal-score" aria-live="polite">{noScore ? '—' : goalScore}</output>
					<label for="goal-score" class="sr-only">Goal score</label>
					<input
						id="goal-score"
						type="range"
						min={GOAL_SCORE_MIN}
						max={GOAL_SCORE_MAX}
						step="10"
						bind:value={goalScore}
						disabled={noScore}
					/>
					<div class="presets" role="group" aria-label="Quick picks">
						{#each [1100, 1200, 1300, 1400, 1500] as s (s)}
							<button
								class="chip pick"
								aria-pressed={!noScore && goalScore === s}
								onclick={() => {
									noScore = false;
									goalScore = s;
								}}>{s}</button
							>
						{/each}
					</div>
					<label class="check">
						<input type="checkbox" bind:checked={noScore} />
						<span>Not sure yet</span>
					</label>
				</div>
				<div class="nav">
					<button class="btn btn-ghost" onclick={() => go('date')}><Icon name="back" size={18} /> Back</button>
					<button class="btn btn-accent grow" onclick={saveScore}>Continue <Icon name="arrow" size={18} /></button>
				</div>
			{:else if step === 'daily'}
				<h1 tabindex="-1" bind:this={heading}>Pick a daily goal</h1>
				<p class="lead dim">Hit it each day to grow your streak.</p>
				<fieldset class="goals">
					<legend class="sr-only">Daily XP goal</legend>
					{#each DAILY_GOALS as g (g)}
						<label class="goal">
							<input type="radio" name="daily" value={g} bind:group={dailyGoal} />
							<span class="goal-xp">{g}<small>XP</small></span>
							<span class="goal-text"><strong>{GOAL_LABELS[g][0]}</strong><span class="dim">{GOAL_LABELS[g][1]}</span></span>
							<span class="tick" aria-hidden="true"><Icon name="check" size={18} stroke={3} /></span>
						</label>
					{/each}
				</fieldset>
				<div class="nav">
					<button class="btn btn-ghost" onclick={() => go('score')}><Icon name="back" size={18} /> Back</button>
					<button class="btn btn-accent grow" onclick={saveDaily}>Continue <Icon name="arrow" size={18} /></button>
				</div>
			{:else if step === 'intro'}
				<div class="mascot" aria-hidden="true"><Icon name="star" size={50} /></div>
				<h1 tabindex="-1" bind:this={heading}>Quick placement</h1>
				<p class="lead dim">
					{PLACEMENT_SIZE} questions from across the SAT so your first rounds start at the right level. No timer,
					no XP to lose, and answers aren’t marked as you go.
				</p>
				<ul class="facts">
					<li><Icon name="check" size={16} stroke={3} /> About 5 minutes</li>
					<li><Icon name="check" size={16} stroke={3} /> Press A–D or 1–4 to answer, Enter to lock in</li>
					<li><Icon name="check" size={16} stroke={3} /> Not sure? Skip a question</li>
				</ul>
				{#if quizError}<p class="error" role="alert"><Icon name="warn" size={16} /> {quizError}</p>{/if}
				<button class="btn btn-accent btn-block" onclick={startQuiz} disabled={loadingQuiz}>
					{loadingQuiz ? 'Loading…' : 'Start placement'}
					{#if !loadingQuiz}<Icon name="play" size={16} />{/if}
				</button>
				<div class="nav">
					<button class="btn btn-ghost" onclick={() => go('daily')}><Icon name="back" size={18} /> Back</button>
					<button class="btn btn-ghost grow" onclick={finish}>Skip placement</button>
				</div>
			{:else if step === 'quiz' && cur}
				<MathStyles />
				<div class="quiz-head">
					<div
						class="qbar"
						role="progressbar"
						aria-label="Placement progress"
						aria-valuemin={0}
						aria-valuemax={quiz.length}
						aria-valuenow={qi}
					>
						<span style:width="{(qi / quiz.length) * 100}%"></span>
					</div>
					<span class="qcount">{qi + 1}/{quiz.length}</span>
				</div>
				{#key qi}
					<div class="q-in">
						<p class="eyebrow">
							{skillNames.get(cur.item.skill)?.world ?? ''} · {skillNames.get(cur.item.skill)?.skill ?? cur.item.skill}
						</p>
						<h1 tabindex="-1" bind:this={heading} class="sr-only">Question {qi + 1} of {quiz.length}</h1>
						{#if cur.item.passageHtml}<div class="card passage rich">{@html cur.item.passageHtml}</div>{/if}
						<div class="card stem rich" id="pstem-{cur.item.id}">{@html cur.item.stemHtml}</div>
						{#if cur.item.format === 'mcq'}
							<fieldset class="choices" aria-labelledby="pstem-{cur.item.id}">
								{#each cur.item.choices as c (c.id)}
									<label class="choice" class:selected={selected === c.id}>
										<input type="radio" name="pchoice" value={c.id} bind:group={selected} />
										<span class="letter" aria-hidden="true">{c.id}</span>
										<span class="rich text">{@html c.html}</span>
									</label>
								{/each}
							</fieldset>
						{:else}
							<div class="grid-answer">
								<label for="pgrid" class="dim">Your answer (a number or a fraction like 7/2)</label>
								<input
									id="pgrid"
									bind:this={gridEl}
									bind:value={gridInput}
									type="text"
									inputmode="decimal"
									autocomplete="off"
									spellcheck="false"
									maxlength="12"
								/>
							</div>
						{/if}
					</div>
				{/key}
				<div class="nav">
					<button class="btn btn-ghost" onclick={() => lockIn(true)}>Not sure</button>
					<button class="btn btn-primary grow" disabled={!canLock} onclick={() => lockIn()}>
						{qi + 1 >= quiz.length ? 'Finish' : 'Lock in'}
					</button>
				</div>
			{:else if step === 'done'}
				<div class="mascot party" aria-hidden="true"><Icon name="check" size={54} stroke={3} /></div>
				<h1 tabindex="-1" bind:this={heading}>You’re all set!</h1>
				{#if answers.length}
					{@const right = answers.filter((a) => a.correct).length}
					<p class="lead dim">You got {right} of {answers.length}. Here’s where each skill starts:</p>
					<ul class="placed">
						{#each Object.entries(ratings) as [key, r] (key)}
							{@const skillId = key.split('/')[1] ?? key}
							{@const l = label(r)}
							<li class="card">
								<span>
									<strong>{skillNames.get(skillId)?.skill ?? skillId}</strong>
									<span class="dim small">{skillNames.get(skillId)?.world}</span>
								</span>
								<span class="tag {l.tone}">{l.text}</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="lead dim">Your first rounds start in the middle and adapt as you play.</p>
				{/if}
				<button class="btn btn-accent btn-block" onclick={finish}>Let’s go <Icon name="arrow" size={18} /></button>
			{/if}
		</section>
	{/key}
</main>

<style>
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-top: 16px;
		padding-bottom: 8px;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 9px;
	}
	.logo {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: var(--primary);
		color: var(--accent);
		box-shadow: 0 3px 0 var(--primary-edge);
	}
	.word {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.3rem;
		letter-spacing: -0.03em;
	}
	.skip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 12px;
		border-radius: 12px;
		border: 0;
		background: none;
		color: var(--text-dim);
		font-weight: 700;
		cursor: pointer;
	}
	.skip:hover {
		color: var(--text);
	}
	.onboard {
		display: grid;
		gap: 18px;
		padding-bottom: 48px;
	}
	.dots {
		list-style: none;
		margin: 6px 0 0;
		padding: 0;
		display: flex;
		gap: 6px;
	}
	.dots li {
		flex: 1;
		height: 8px;
		border-radius: 999px;
		background: var(--surface-2);
		transition: background 0.3s;
	}
	.dots li.done {
		background: var(--primary);
	}
	.dots li.on {
		background: var(--accent);
	}
	.step {
		display: grid;
		gap: 16px;
		animation: bh-rise 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	.mascot {
		justify-self: start;
		display: grid;
		place-items: center;
		width: 92px;
		height: 92px;
		border-radius: 26px;
		background: var(--primary);
		color: var(--accent);
		box-shadow: 0 6px 0 var(--primary-edge);
		animation: bh-float 3.4s ease-in-out infinite;
	}
	.mascot.party {
		background: var(--good);
		color: var(--on-good);
		box-shadow: 0 6px 0 var(--good-edge);
		animation: bh-pop 0.5s ease;
	}
	h1 {
		font-size: 2.1rem;
	}
	h1:focus {
		outline: none;
	}
	h1:focus-visible {
		outline: 3px solid var(--accent);
	}
	.lead {
		margin: -6px 0 0;
		font-size: 1.05rem;
	}
	.field {
		display: grid;
		gap: 10px;
		padding: 16px;
	}
	.field > label:first-child {
		font-weight: 800;
	}
	input[type='date'] {
		font: inherit;
		font-weight: 700;
		font-size: 1.15rem;
		min-height: 52px;
		padding: 8px 14px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--bg);
		color: var(--text);
		color-scheme: inherit;
	}
	input[type='date']:focus-visible {
		border-color: var(--primary);
	}
	input:disabled {
		opacity: 0.5;
	}
	.hint {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		color: var(--accent-ink);
	}
	.hint :global(svg) {
		color: var(--flame);
	}
	.check {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		cursor: pointer;
	}
	.check input,
	.goal input {
		width: 20px;
		height: 20px;
		accent-color: var(--primary);
	}
	.score-card {
		justify-items: stretch;
	}
	.score {
		justify-self: center;
		font-family: var(--display);
		font-weight: 800;
		font-size: 3.6rem;
		line-height: 1;
		color: var(--accent-ink);
	}
	.score.muted {
		color: var(--text-dim);
	}
	input[type='range'] {
		width: 100%;
		min-height: 44px;
		accent-color: var(--primary);
	}
	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		justify-content: center;
	}
	.pick {
		border: 2px solid transparent;
		cursor: pointer;
		min-width: 64px;
		justify-content: center;
	}
	.pick[aria-pressed='true'] {
		border-color: var(--primary);
		background: color-mix(in srgb, var(--primary) 22%, var(--surface));
	}
	.nav {
		display: flex;
		gap: 10px;
	}
	.grow {
		flex: 1;
	}
	.goals {
		border: 0;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.goal {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 14px 16px;
		border-radius: var(--radius);
		border: 2px solid var(--border);
		background: var(--surface);
		box-shadow: 0 4px 0 var(--border);
		cursor: pointer;
		transition:
			border-color 0.15s,
			transform 0.08s;
	}
	.goal input {
		position: absolute;
		opacity: 0;
	}
	.goal:has(input:focus-visible) {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}
	.goal:has(input:checked) {
		border-color: var(--primary);
		background: color-mix(in srgb, var(--primary) 16%, var(--surface));
		box-shadow: 0 4px 0 var(--primary-edge);
	}
	.goal-xp {
		display: grid;
		place-items: center;
		width: 64px;
		height: 56px;
		border-radius: 14px;
		background: var(--surface-2);
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.4rem;
		line-height: 1;
	}
	.goal-xp small {
		font-size: 0.7rem;
		color: var(--text-dim);
	}
	.goal-text {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.tick {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		border: 2px solid var(--border);
		color: transparent;
	}
	.goal:has(input:checked) .tick {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
		animation: bh-pop 0.3s ease;
	}
	.facts {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.facts li {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.facts :global(svg) {
		color: var(--good);
		flex: none;
	}
	.error {
		margin: 0;
		display: flex;
		gap: 8px;
		align-items: center;
		color: var(--bad);
		font-weight: 700;
	}
	.quiz-head {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 6px;
	}
	.qbar {
		flex: 1;
		height: 12px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.qbar span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent);
		transition: width 0.3s ease;
	}
	.qcount {
		font-family: var(--display);
		font-weight: 800;
		color: var(--text-dim);
	}
	.q-in {
		display: grid;
		gap: 14px;
		animation: bh-rise 0.3s ease;
	}
	.eyebrow {
		margin: 0;
		font-size: 0.78rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-dim);
	}
	.passage {
		padding: 14px 16px;
	}
	.stem {
		padding: 18px;
		font-size: 1.15rem;
		font-weight: 500;
	}
	.choices {
		border: 0;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
		min-width: 0;
	}
	.choice {
		position: relative;
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 10px 14px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--surface);
		box-shadow: 0 4px 0 var(--border);
		cursor: pointer;
	}
	.choice input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.choice:has(input:focus-visible) {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}
	.choice.selected {
		border-color: var(--primary);
		background: color-mix(in srgb, var(--primary) 16%, var(--surface));
		box-shadow: 0 4px 0 var(--primary-edge);
	}
	.letter {
		flex: none;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 10px;
		background: var(--surface-2);
		font-family: var(--display);
		font-weight: 800;
		color: var(--text-dim);
	}
	.selected .letter {
		background: var(--primary);
		color: #fff;
	}
	.text {
		flex: 1;
		min-width: 0;
	}
	.grid-answer {
		display: grid;
		gap: 6px;
	}
	.grid-answer input {
		font: inherit;
		font-family: var(--display);
		font-size: 1.6rem;
		font-weight: 800;
		padding: 12px 16px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--surface);
		color: var(--text);
		width: 100%;
		max-width: 260px;
	}
	.grid-answer input:focus-visible {
		border-color: var(--primary);
	}
	.placed {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.placed li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
		padding: 12px 14px;
		animation: bh-rise 0.4s ease both;
	}
	.placed li > span:first-child {
		display: flex;
		flex-direction: column;
	}
	.small {
		font-size: 0.85rem;
	}
	.tag {
		flex: none;
		padding: 4px 10px;
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 800;
		background: var(--surface-2);
	}
	.tag.hi {
		background: var(--accent);
		color: var(--on-accent);
	}
	.tag.mid {
		background: color-mix(in srgb, var(--primary) 30%, var(--surface-2));
	}
</style>
