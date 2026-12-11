<script lang="ts">
	// Speed Math: a 60-second mental-math sprint (PLAN.md §4 "Mini-games").
	import { onDestroy, onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { comboMultiplier } from '#lib/engine/scoring.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { playFeedback } from '#lib/state/feedback-audio.ts';
	import { makeRng, newSeed, type Rng } from '../rng.ts';
	import { gameXp, games } from '../store.svelte.ts';
	import CountdownRing from '../ui/CountdownRing.svelte';
	import GameHeader from '../ui/GameHeader.svelte';
	import GameIntro from '../ui/GameIntro.svelte';
	import GameOver from '../ui/GameOver.svelte';
	import { readChallenge, type Challenge } from '../challenge.ts';
	import { levelFor, nextProblem, speedPoints, type Problem } from './generators.ts';

	type Phase = 'intro' | 'play' | 'over';
	let phase = $state<Phase>('intro');
	let problem = $state<Problem | null>(null);
	let input = $state('');
	let points = $state(0);
	let correct = $state(0);
	let answered = $state(0);
	let streak = $state(0);
	let maxStreak = $state(0);
	let left = $state(60);
	let flash = $state<{ k: number; good: boolean; text: string; trick?: string } | null>(null);
	let announce = $state('');
	let result = $state({ xp: 0, newBest: false });

	let rng: Rng = Math.random;
	let endAt = 0;
	let clock: ReturnType<typeof setInterval> | undefined;
	let challenge = $state<Challenge>();
	let seed = $state(0);

	const pace = $derived(challenge?.pace ?? progress.data.settings.timerMode);
	const duration = $derived(pace === 'relaxed' ? 120 : 60);
	const level = $derived(levelFor(correct));
	const mult = $derived(comboMultiplier(streak));

	function start() {
		games.init();
		seed = challenge?.seed ?? newSeed();
		rng = makeRng(seed);
		points = correct = answered = streak = maxStreak = 0;
		input = '';
		flash = null;
		left = duration;
		endAt = performance.now() + duration * 1000;
		problem = nextProblem(rng, 1);
		phase = 'play';
		announce = `Go! ${problem.prompt} ${problem.ask}`;
		clearInterval(clock);
		clock = setInterval(() => {
			left = Math.max(0, (endAt - performance.now()) / 1000);
			if (left <= 0) finish();
		}, 100);
	}

	function advance() {
		problem = nextProblem(rng, level, problem?.gen);
		input = '';
	}

	function hit() {
		playFeedback(true);
		if (!problem) return;
		streak += 1;
		correct += 1;
		answered += 1;
		maxStreak = Math.max(maxStreak, streak);
		const gained = speedPoints(levelFor(correct - 1), comboMultiplier(streak));
		points += gained;
		flash = { k: answered, good: true, text: `+${gained}` };
		advance();
		announce = `Correct, plus ${gained}. ${problem.prompt} ${problem.ask}`;
	}

	function miss() {
		if (!problem) return;
		playFeedback(false);
		const p = problem;
		streak = 0;
		answered += 1;
		const answerText = `${p.prompt} ${p.ask === '=' ? '=' : `→ ${p.ask}`} ${p.answer < 0 ? `−${-p.answer}` : p.answer}`;
		flash = { k: answered, good: false, text: answerText, trick: p.trick };
		advance();
		announce = `Not quite. ${answerText}. Next: ${problem.prompt} ${problem.ask}`;
	}

	function type(ch: string) {
		if (phase !== 'play' || !problem) return;
		if (ch === '-') input = input.startsWith('-') ? input.slice(1) : '-' + input;
		else if (input.replace('-', '').length < 6) input += ch;
		const v = Number(input);
		if (input !== '' && input !== '-' && v === problem.answer) hit();
	}

	function erase() {
		if (phase === 'play') input = input.slice(0, -1);
	}

	function submit() {
		if (phase !== 'play' || input === '' || input === '-') return;
		miss();
	}

	function finish() {
		if (phase !== 'play') return;
		clearInterval(clock);
		left = 0;
		const xp = gameXp(points);
		progress.addXp(xp);
		result = { xp, newBest: games.recordRun('speed', points) };
		phase = 'over';
		announce = `Time! ${points} points.`;
	}

	function onKey(e: KeyboardEvent) {
		if (phase !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
		if (/^\d$/.test(e.key)) type(e.key);
		else if (e.key === '-' || e.key === '_') type('-');
		else if (e.key === 'Backspace') erase();
		else if (e.key === 'Enter') submit();
		else return;
		e.preventDefault();
	}

	onMount(() => {
		games.init();
		challenge = readChallenge(location.search);
	});
	onDestroy(() => clearInterval(clock));

	const display = $derived(input === '' ? '' : input.replace('-', '−'));
	const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
</script>

<svelte:window onkeydown={onKey} />
<div class="sr-only" aria-live="polite">{announce}</div>

<GameHeader title="Speed Math">
	{#if phase === 'play'}<span class="chip lvl">Lv {level}</span>{/if}
</GameHeader>

{#if phase === 'intro'}
	<GameIntro
		target={challenge?.target}
		icon="bolt"
		name="Speed Math"
		blurb="{duration} seconds of mental math. How far can you get?"
		rules={[
			'Type the answer; it locks in the moment it is right.',
			'Hit 3, 6 and 10 in a row for ×1.5, ×2 and ×3 combos.',
			'Questions get harder as you score. A wrong answer shows the shortcut.'
		]}
		keys="type digits, − for minus, Backspace to fix, Enter to give up on one."
		best={games.data.games.speed.best}
		onStart={start}
	/>
{:else if phase === 'play' && problem}
	<main class="wrap play">
		<div class="hud">
			<div class="stat">
				<span class="lbl">Score</span>
				<strong class="val">{points}</strong>
			</div>
			<CountdownRing {left} total={duration} />
			<div class="stat right">
				<span class="lbl">Combo</span>
				{#key streak}
					<strong class="val combo" class:hot={mult > 1}>
						{#if mult > 1}<Icon name="flame" size={18} />×{mult}{:else}{streak}{/if}
					</strong>
				{/key}
			</div>
		</div>

		<section class="card prompt" aria-label="Question">
			{#key problem}
				<p class="expr">{problem.prompt}</p>
			{/key}
			<div class="answer-row">
				<span class="ask">{problem.ask}</span>
				{#key flash?.k}
					<span class="answer" class:bad={flash && !flash.good && input === ''} aria-label="Your answer: {display || 'empty'}">
						{display}<i class="caret" aria-hidden="true"></i>
					</span>
				{/key}
			</div>
			<div class="feedback" aria-hidden="true">
				{#if flash}
					{#key flash.k}
						{#if flash.good}
							<span class="plus">{flash.text}</span>
						{:else}
							<span class="miss"><Icon name="x" size={14} stroke={3} /> {flash.text}</span>
							<span class="trick"><Icon name="bolt" size={13} /> {flash.trick}</span>
						{/if}
					{/key}
				{/if}
			</div>
		</section>

		<div class="pad" role="group" aria-label="Number pad">
			{#each KEYS as k (k)}
				<button class="key" onclick={() => type(k)}>{k}</button>
			{/each}
			<button class="key fn" onclick={() => type('-')} aria-label="Toggle minus sign">±</button>
			<button class="key" onclick={() => type('0')}>0</button>
			<button class="key fn" onclick={erase} aria-label="Delete last digit"><Icon name="erase" size={24} stroke={2} /></button>
		</div>
		<button class="btn btn-ghost btn-block skip" onclick={submit} disabled={input === '' || input === '-'}>
			Check · Enter
		</button>
	</main>
{:else if phase === 'over'}
	<GameOver
		game="speed"
		{seed}
		{pace}
		target={challenge?.target}
		title="Time!"
		{points}
		best={games.data.games.speed.best}
		newBest={result.newBest}
		xp={result.xp}
		stats={[
			{ label: 'Correct', value: `${correct}` },
			{ label: 'Accuracy', value: answered ? `${Math.round((correct / answered) * 100)}%` : '–' },
			{ label: 'Best combo', value: `${maxStreak}` },
			{ label: 'Top level', value: `${levelFor(correct)}` }
		]}
		onReplay={start}
	/>
{/if}

<style>
	.lvl {
		color: var(--accent-ink);
	}
	.play {
		display: grid;
		gap: 14px;
		padding-bottom: 32px;
	}
	.hud {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 8px;
	}
	.stat {
		display: grid;
		gap: 2px;
	}
	.stat.right {
		justify-items: end;
		text-align: right;
	}
	.lbl {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-dim);
	}
	.val {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.9rem;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.combo {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		animation: bh-pop 0.35s ease;
	}
	.combo.hot {
		color: var(--flame);
	}

	.prompt {
		display: grid;
		justify-items: center;
		gap: 8px;
		padding: 18px 14px 12px;
		border-radius: 24px;
		text-align: center;
	}
	.expr {
		margin: 0;
		font-family: var(--display);
		font-weight: 800;
		font-size: clamp(1.6rem, 7vw, 2.5rem);
		line-height: 1.15;
		animation: bh-rise 0.25s ease;
		overflow-wrap: anywhere;
	}
	.answer-row {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.ask {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.5rem;
		color: var(--text-dim);
	}
	.answer {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 140px;
		height: 60px;
		padding: 0 14px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--primary);
		background: color-mix(in srgb, var(--primary) 12%, var(--surface));
		box-shadow: 0 4px 0 var(--primary-edge);
		font-family: var(--display);
		font-weight: 800;
		font-size: 2rem;
		font-variant-numeric: tabular-nums;
	}
	.answer.bad {
		border-color: var(--bad);
		box-shadow: 0 4px 0 color-mix(in srgb, var(--bad) 60%, black);
		animation: bh-shake 0.4s ease;
	}
	.caret {
		width: 3px;
		height: 1.1em;
		margin-left: 3px;
		border-radius: 2px;
		background: var(--accent);
		animation: blink 1s steps(1) infinite;
	}
	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
	.feedback {
		min-height: 3.4em;
		display: grid;
		align-content: start;
		justify-items: center;
		gap: 2px;
		font-size: 0.92rem;
	}
	.plus {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.4rem;
		color: var(--good);
		animation: float-up 0.7s ease both;
	}
	.miss {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-weight: 800;
		color: var(--bad);
		animation: bh-pop 0.3s ease;
	}
	.trick {
		color: var(--text-dim);
		line-height: 1.35;
	}
	.trick :global(svg) {
		color: var(--accent-ink);
		vertical-align: -1px;
	}
	@keyframes float-up {
		0% {
			opacity: 0;
			transform: translateY(10px) scale(0.8);
		}
		40% {
			opacity: 1;
			transform: translateY(-2px) scale(1.15);
		}
		100% {
			opacity: 0.85;
			transform: translateY(-4px) scale(1);
		}
	}

	.pad {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
		width: 100%;
		max-width: 420px;
		justify-self: center;
	}
	.key {
		min-height: 56px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--surface);
		box-shadow: 0 4px 0 var(--border);
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.5rem;
		cursor: pointer;
		display: grid;
		place-items: center;
		transition:
			transform 0.06s,
			box-shadow 0.06s;
		touch-action: manipulation;
	}
	.key:active {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--border);
	}
	.key.fn {
		background: var(--surface-2);
		color: var(--text-dim);
	}
	.skip {
		max-width: 420px;
		justify-self: center;
		min-height: 46px;
	}
</style>
