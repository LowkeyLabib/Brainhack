<script lang="ts" module>
	import type { QuestionItem as Q } from '#lib/content/types.ts';
	/**
	 * A round across several skills (review queue, Daily Brainhack). Optional: without it the
	 * round plays one skill from `pool`, as before.
	 */
	export interface MixedRound {
		title: string;
		exitHref: string;
		exitLabel: string;
		/** The round's questions, called at the start of each round. */
		pick: () => Q[];
		/** After each answer is recorded. */
		onAnswer?: (item: Q, correct: boolean) => void;
		/** At the end; returns extra bonus XP to add (e.g. the once-a-day bonus). */
		onFinish?: (correct: number, total: number) => number;
		/** Shown on the results screen when onFinish paid a bonus. */
		bonusNote?: string;
		/** Offer "Next round" on the results screen. */
		replay?: boolean;
	}
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { onDestroy, onMount, tick } from 'svelte';
	import EvidenceFigure from './EvidenceFigure.svelte';
	import Results, { type RoundLog } from './Results.svelte';
	import ShortcutCard from './ShortcutCard.svelte';
	import Icon from './Icon.svelte';
	import MathStyles from './MathStyles.svelte';
	import { skillName } from '#lib/content/load.ts';
	import { techniques } from '#lib/content/techniques.ts';
	import type { ChoiceId, QuestionItem, SkillInfo, WorldInfo } from '#lib/content/types.ts';
	import { isGridCorrect } from '#lib/engine/answer.ts';
	import { levelFromXp } from '#lib/engine/levels.ts';
	import { tier, type Tier } from '#lib/engine/rating.ts';
	import { answerXp, comboMultiplier, roundBonus, XP, type AnswerXp } from '#lib/engine/scoring.ts';
	import { filterReported, pickRound } from '#lib/engine/select.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { recordOnlineAttempt } from '#lib/state/attempts.ts';
	import { playFeedback } from '#lib/state/feedback-audio.ts';
	import { currentDifficulty, refreshDifficulty } from '#lib/state/difficulty.ts';

	let {
		world,
		skill,
		pool = [],
		mixed
	}: { world?: WorldInfo; skill?: SkillInfo; pool?: QuestionItem[]; mixed?: MixedRound } = $props();

	const ROUND_SIZE = 8;
	const GOT_IT_DELAY_MS = 3000;

	type Phase = 'loading' | 'question' | 'feedback' | 'done';
	let phase = $state<Phase>('loading');
	let items = $state<QuestionItem[]>([]);
	let idx = $state(0);
	let selected = $state<ChoiceId | null>(null);
	let gridInput = $state('');
	let lastCorrect = $state(false);
	let lastXp = $state<AnswerXp | null>(null);
	let streak = $state(0);
	let maxCombo = $state(0);
	let log = $state<RoundLog[]>([]);
	let peek = $state(false);
	let gotItAt = $state(0);
	let newCards = $state<string[]>([]);
	let cardIsNew = $state(false);
	let announce = $state('');
	let bonus = $state(0);
	let levelBefore = $state(1);
	let tierBefore = $state<Tier>('none');
	let tierAfter = $state<Tier>('none');
	let reported = $state<string | null>(null);
	let extraBonus = $state(0);
	let disposed = false;

	let shownAt = 0;
	let elapsed = $state(0);
	let clock: ReturnType<typeof setInterval> | undefined;
	let feedbackBtn = $state<HTMLButtonElement>();
	let gridEl = $state<HTMLInputElement>();
	let resultsEl = $state<HTMLElement>();

	const item = $derived(items[idx]);
	const timed = $derived(progress.data.settings.timerMode === 'normal');
	const technique = $derived(item ? techniques[item.shortcut.technique] : undefined);
	const timeLeftPct = $derived(item ? Math.max(0, 1 - elapsed / (item.timeSec * 1000)) : 1);
	const overtime = $derived(item ? elapsed > item.timeSec * 1000 : false);
	const canCheck = $derived(
		phase === 'question' && (item?.format === 'mcq' ? selected !== null : gridInput.trim() !== '')
	);
	const gotItReady = $derived(phase === 'feedback' && !lastCorrect && elapsed >= gotItAt);
	const gotItPct = $derived(
		phase === 'feedback' && !lastCorrect ? Math.min(1, Math.max(0, 1 - (gotItAt - elapsed) / GOT_IT_DELAY_MS)) : 1
	);
	const gotItWait = $derived(Math.max(0, Math.ceil((gotItAt - elapsed) / 1000)));

	function startRound() {
		progress.init();
		levelBefore = progress.level;
		if (mixed) {
			tierBefore = 'none';
			items = mixed.pick();
		} else {
			const st = progress.skill(world!.exam, skill!.id);
			tierBefore = tier(st);
			items = pickRound(filterReported(pool, progress.data.hidden), st?.rating ?? 1000,
				progress.data.items, ROUND_SIZE, Date.now(), Math.random, currentDifficulty());
		}
		idx = 0;
		streak = 0;
		maxCombo = 0;
		log = [];
		newCards = [];
		bonus = 0;
		extraBonus = 0;
		showQuestion();
	}

	function showQuestion() {
		selected = null;
		gridInput = '';
		peek = false;
		cardIsNew = false;
		lastXp = null;
		shownAt = performance.now();
		elapsed = 0;
		phase = items.length ? 'question' : 'done';
		if (items[idx]?.format === 'grid') tick().then(() => gridEl?.focus());
	}

	function check() {
		if (!canCheck || !item) return;
		const timeMs = performance.now() - shownAt;
		const correct =
			item.format === 'mcq' ? selected === item.answer : isGridCorrect(gridInput, item.answer);
		playFeedback(correct);
		const isReview = progress.isReview(item);
		streak = correct ? streak + 1 : 0;
		maxCombo = Math.max(maxCombo, streak);
		const xp = answerXp({
			correct,
			difficulty: item.difficulty,
			streak,
			timeMs,
			timeSec: item.timeSec,
			timed,
			isReview
		});
		progress.recordAnswer(item, correct);
		recordOnlineAttempt(item.id, item.rev, item.format === 'mcq' ? selected ?? '' : gridInput, correct);
		mixed?.onAnswer?.(item, correct);
		progress.addXp(xp.total);
		log.push({ id: item.id, correct, xp: xp.total, timeMs });
		lastCorrect = correct;
		lastXp = xp;
		if (!correct) {
			openShortcut();
			gotItAt = elapsed + GOT_IT_DELAY_MS;
		}
		const answerText = item.format === 'mcq' ? `choice ${item.answer}` : item.answer.value;
		announce = correct ? `Correct. Plus ${xp.total} XP.` : `Not quite. The answer is ${answerText}. Shortcut shown.`;
		phase = 'feedback';
		tick().then(() => feedbackBtn?.focus());
	}

	function openShortcut() {
		if (!item) return;
		peek = true;
		cardIsNew = progress.collectCard(item.shortcut.technique);
		if (cardIsNew) newCards.push(item.shortcut.technique);
	}

	function gotIt() {
		if (!gotItReady) return;
		progress.addXp(XP.GOT_IT);
		const last = log[log.length - 1];
		if (last) last.xp += XP.GOT_IT;
		next();
	}

	function next() {
		if (idx + 1 >= items.length) return finish();
		idx += 1;
		showQuestion();
	}

	function finish() {
		const correct = log.filter((l) => l.correct).length;
		extraBonus = log.length ? (mixed?.onFinish?.(correct, log.length) ?? 0) : 0;
		bonus = roundBonus(correct, log.length) + extraBonus;
		progress.addXp(bonus);
		tierAfter = mixed ? 'none' : tier(progress.skill(world!.exam, skill!.id));
		phase = 'done';
		announce = `Round complete. ${correct} of ${log.length} correct.`;
		tick().then(() => {
			window.scrollTo({ top: 0 });
			resultsEl?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
		});
	}

	/** Report: hide the question from this player for good; skip it if it hasn't been answered. */
	function report() {
		if (!item) return;
		progress.hideItem(item.id);
		if (phase === 'question') {
			reported = null;
			items.splice(idx, 1);
			if (idx >= items.length) return finish();
			showQuestion();
			announce = 'Reported and skipped. You won’t see that question again.';
		} else {
			reported = item.id;
			tick().then(() => feedbackBtn?.focus());
		}
	}

	function onKey(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const inInput = e.target instanceof HTMLInputElement && e.target.type === 'text';
		if (phase === 'question' && item?.format === 'mcq' && !inInput) {
			const k = e.key.toUpperCase();
			const map: Record<string, ChoiceId> = { A: 'A', B: 'B', C: 'C', D: 'D', '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
			if (map[k]) {
				selected = map[k]!;
				e.preventDefault();
				return;
			}
		}
		if (e.key === 'Enter') {
			if (phase === 'question' && canCheck) {
				e.preventDefault();
				check();
			} else if (phase === 'feedback' && e.target === document.body) {
				e.preventDefault();
				if (lastCorrect) next();
				else gotIt();
			}
		}
	}

	onMount(() => {
		if (mixed) startRound();
		else void refreshDifficulty().then(() => { if (!disposed) startRound(); });
		clock = setInterval(() => {
			if (phase === 'question' || phase === 'feedback') elapsed = performance.now() - shownAt;
		}, 200);
	});
	onDestroy(() => {
		disposed = true;
		clearInterval(clock);
	});
</script>

<svelte:window onkeydown={onKey} />

<MathStyles />

<div class="sr-only" aria-live="polite">{announce}</div>

{#if phase === 'done'}
	<div class="wrap done" bind:this={resultsEl}>
		<Results
			title={mixed ? mixed.title : skill!.name}
			backHref={mixed ? mixed.exitHref : resolve('/world/[world]', { world: world!.id })}
			backLabel={mixed ? mixed.exitLabel : `Back to ${world!.name}`}
			bonusNote={extraBonus > 0 ? mixed?.bonusNote : undefined}
			starsFromAccuracy={!!mixed}
			{log}
			{bonus}
			{maxCombo}
			{levelBefore}
			levelAfter={levelFromXp(progress.data.xp)}
			{tierBefore}
			{tierAfter}
			{newCards}
			onReplay={!mixed || mixed.replay ? startRound : undefined}
		/>
	</div>
{:else}
	<header class="round-head wrap">
		<a class="exit" href={mixed ? mixed.exitHref : resolve('/world/[world]', { world: world!.id })} aria-label="Leave round">
			<Icon name="x" size={20} />
		</a>
		<div class="segments" aria-label="Question {idx + 1} of {items.length}">
			{#each items as it, i (it.id)}
				<span
					class:good={log[i]?.correct === true}
					class:bad={log[i]?.correct === false}
					class:current={i === idx && phase !== 'feedback'}
				></span>
			{/each}
		</div>
		<span class="combo" class:hot={streak >= 3} aria-label="Combo: {streak} in a row">
			{#if streak >= 3}{#key streak}<span class="combo-in"><Icon name="flame" size={16} /> ×{comboMultiplier(streak)}</span>{/key}{:else}{idx + 1}/{items.length}{/if}
		</span>
	</header>

	{#if item}
		<main class="wrap q">
			{#key item.id}
				<div class="q-in">
					<div class="q-top">
						<p class="skill-label">
							<span>{mixed ? skillName(item.world, item.skill) : skill!.name}</span>
							<span class="pips" aria-label="Difficulty {item.difficulty} of 5">
								{#each [1, 2, 3, 4, 5] as d (d)}<i class:on={d <= item.difficulty}></i>{/each}
							</span>
						</p>
						{#if timed}
							<div class="timer" class:over={overtime} aria-hidden="true">
								<span style:width="{(phase === 'question' ? timeLeftPct : 0) * 100}%"></span>
							</div>
						{/if}
					</div>

					{#if item.passageHtml || (item.format === 'mcq' && item.figure)}
						{@const figure = item.format === 'mcq' ? item.figure : undefined}
						<div class="card passage rich">
							{#if item.passageHtml}<div>{@html item.passageHtml}</div>{/if}
							{#if figure}<EvidenceFigure data={figure} />{/if}
						</div>
					{/if}
					<div class="stem card rich" id="stem-{item.id}">{@html item.stemHtml}</div>

					{#if item.format === 'mcq'}
						<fieldset class="choices" aria-labelledby="stem-{item.id}" disabled={phase !== 'question'}>
							{#each item.choices as c (c.id)}
								{@const isAnswer = phase === 'feedback' && c.id === item.answer}
								{@const isWrongPick = phase === 'feedback' && c.id === selected && !lastCorrect}
								<label
									class="choice"
									class:selected={selected === c.id}
									class:correct={isAnswer}
									class:wrong={isWrongPick}
								>
									<input type="radio" name="choice-{item.id}" value={c.id} bind:group={selected} />
									<span class="letter" aria-hidden="true">{c.id}</span>
									<span class="rich text">{@html c.html}</span>
									{#if isAnswer}<span class="mark" role="img" aria-label="correct answer"><Icon name="check" size={20} stroke={3} /></span>{/if}
									{#if isWrongPick}<span class="mark" role="img" aria-label="your answer"><Icon name="x" size={20} stroke={3} /></span>{/if}
								</label>
							{/each}
						</fieldset>
					{:else}
						<div class="grid-answer">
							<label for="grid-{item.id}" class="dim">Your answer (a number or a fraction like 7/2)</label>
							<input
								id="grid-{item.id}"
								bind:this={gridEl}
								bind:value={gridInput}
								type="text"
								inputmode="decimal"
								autocomplete="off"
								spellcheck="false"
								maxlength="12"
								disabled={phase !== 'question'}
								class:correct={phase === 'feedback' && lastCorrect}
								class:wrong={phase === 'feedback' && !lastCorrect}
							/>
						</div>
					{/if}
				</div>
			{/key}

			{#if phase === 'feedback'}
				<section class="sheet" class:good={lastCorrect} class:bad={!lastCorrect}>
					{#if lastCorrect && lastXp}
						<div class="fb-head">
							<span class="burst" aria-hidden="true"><Icon name="check" size={26} stroke={3.2} /></span>
							<strong class="big">{lastXp.multiplier > 1 ? 'Combo hit!' : lastXp.fast ? 'Lightning fast!' : 'Direct hit!'}</strong>
							<span class="xp-float">+{lastXp.total} XP</span>
						</div>
						{#if lastXp.fast || lastXp.multiplier > 1 || lastXp.comeback}
							<div class="chips">
								{#if lastXp.fast}<span class="chip"><Icon name="bolt" size={14} /> Fast +25%</span>{/if}
								{#if lastXp.multiplier > 1}<span class="chip"><Icon name="flame" size={14} /> Combo ×{lastXp.multiplier}</span>{/if}
								{#if lastXp.comeback}<span class="chip"><Icon name="refresh" size={14} /> Comeback +{lastXp.comeback}</span>{/if}
							</div>
						{/if}
						{#if peek}
							<ShortcutCard {item} {technique} newCard={cardIsNew} />
						{:else}
							<button class="link" onclick={openShortcut}><Icon name="bolt" size={15} /> See the shortcut</button>
						{/if}
						<button class="btn btn-good btn-block" bind:this={feedbackBtn} onclick={next}>
							{idx + 1 >= items.length ? 'See results' : 'Next'} <Icon name="arrow" size={18} />
						</button>
					{:else}
						<div class="fb-head">
							<span class="burst" aria-hidden="true"><Icon name="x" size={24} stroke={3.2} /></span>
							<strong class="big">Not quite. Here's the shortcut.</strong>
						</div>
						<ShortcutCard {item} {technique} newCard={cardIsNew} />
						<button
							class="btn btn-accent btn-block got-it"
							bind:this={feedbackBtn}
							onclick={gotIt}
							aria-disabled={!gotItReady}
							class:waiting={!gotItReady}
						>
							<span class="fill" style:width="{gotItPct * 100}%" aria-hidden="true"></span>
							<span class="got-label">
								{#if gotItReady}Got it · +{XP.GOT_IT} XP{:else}Read the shortcut… {gotItWait}{/if}
							</span>
						</button>
					{/if}
				</section>
			{:else}
				<div class="actions">
					<button class="btn btn-primary btn-block" disabled={!canCheck} onclick={check}>Check</button>
				</div>
			{/if}
			<div class="report-row">
				{#if reported === item.id}
					<p class="reported" role="status"><Icon name="check" size={15} stroke={3} /> Reported. You won’t see this question again.</p>
				{:else}
					<button class="report" onclick={report}><Icon name="flag" size={14} /> Report question</button>
				{/if}
			</div>
		</main>
	{:else}
		<main class="wrap q"><p class="dim">Loading questions…</p></main>
	{/if}
{/if}

<style>
	.round-head {
		display: flex;
		align-items: center;
		gap: 12px;
		padding-top: 14px;
		padding-bottom: 12px;
		position: sticky;
		top: 0;
		background: var(--bg);
		z-index: 2;
	}
	.exit {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		color: var(--text-dim);
		background: var(--surface);
		border: 1px solid var(--border);
		flex: none;
	}
	.exit:hover {
		color: var(--text);
	}
	.segments {
		flex: 1;
		display: flex;
		gap: 5px;
	}
	.segments span {
		flex: 1;
		height: 12px;
		border-radius: 999px;
		background: var(--surface-2);
		transition:
			background 0.25s,
			transform 0.25s;
	}
	.segments .current {
		background: var(--primary);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 30%, transparent);
	}
	.segments .good {
		background: var(--good);
		animation: bh-pop 0.35s ease;
	}
	.segments .bad {
		background: repeating-linear-gradient(-45deg, var(--bad) 0 4px, color-mix(in srgb, var(--bad) 45%, transparent) 4px 7px);
		animation: bh-pop 0.35s ease;
	}
	.combo {
		flex: none;
		min-width: 56px;
		text-align: right;
		font-family: var(--display);
		font-weight: 800;
		font-size: 1rem;
		color: var(--text-dim);
	}
	.combo-in {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		color: var(--flame);
		animation: bh-pop 0.4s ease;
	}

	.q {
		display: grid;
		gap: 14px;
		padding-bottom: 40px;
	}
	.q-in {
		display: grid;
		gap: 14px;
		animation: bh-rise 0.3s ease;
	}
	.q-top {
		display: grid;
		gap: 8px;
	}
	.skill-label {
		margin: 0;
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.78rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-dim);
	}
	.pips {
		display: inline-flex;
		gap: 4px;
	}
	.pips i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--surface-2);
	}
	.pips i.on {
		background: var(--accent);
	}
	.timer {
		height: 6px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.timer span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--primary-soft);
		transition: width 0.2s linear;
	}
	.timer.over span {
		background: var(--warn);
	}
	.passage {
		display: grid;
		gap: .75rem;
		padding: 14px 16px;
		font-size: 1.02rem;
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
		transition:
			border-color 0.15s,
			background 0.15s,
			transform 0.08s,
			box-shadow 0.08s;
	}
	.choice:hover {
		border-color: var(--primary-soft);
	}
	.choice:active {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--border);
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
		transition:
			background 0.15s,
			color 0.15s;
	}
	.selected .letter {
		background: var(--primary);
		color: #fff;
	}
	.text {
		flex: 1;
		min-width: 0;
	}
	.mark {
		display: grid;
		place-items: center;
		animation: bh-pop 0.35s ease;
	}
	.choice.correct {
		border-color: var(--good);
		background: var(--good-bg);
		box-shadow:
			0 4px 0 var(--good-edge),
			0 0 24px color-mix(in srgb, var(--good) 40%, transparent);
		animation: bh-pop 0.4s ease;
	}
	.choice.correct .letter {
		background: var(--good);
		color: var(--on-good);
	}
	.choice.correct .mark {
		color: var(--good);
	}
	.choice.wrong {
		border-color: var(--bad);
		background: var(--bad-bg);
		box-shadow: 0 4px 0 color-mix(in srgb, var(--bad) 60%, black);
		animation: bh-shake 0.4s ease;
	}
	.choice.wrong .letter {
		background: var(--bad);
		color: var(--on-bad);
	}
	.choice.wrong .mark {
		color: var(--bad);
	}
	fieldset:disabled .choice {
		cursor: default;
	}
	fieldset:disabled .choice:not(.correct):not(.wrong) {
		opacity: 0.5;
	}

	.grid-answer {
		display: grid;
		gap: 6px;
	}
	.grid-answer label {
		font-size: 0.9rem;
	}
	.grid-answer input {
		font: inherit;
		font-family: var(--display);
		font-size: 1.6rem;
		font-weight: 800;
		padding: 12px 16px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		box-shadow: 0 4px 0 var(--border);
		background: var(--surface);
		color: var(--text);
		width: 100%;
		max-width: 260px;
	}
	.grid-answer input:focus {
		border-color: var(--primary);
		box-shadow: 0 4px 0 var(--primary-edge);
		outline: none;
	}
	.grid-answer input.correct {
		border-color: var(--good);
		background: var(--good-bg);
		box-shadow: 0 4px 0 var(--good-edge);
	}
	.grid-answer input.wrong {
		border-color: var(--bad);
		background: var(--bad-bg);
		animation: bh-shake 0.4s ease;
	}

	.sheet {
		display: grid;
		gap: 14px;
		padding: 18px;
		border-radius: 24px;
		background: var(--surface);
		border: 2px solid var(--border);
		animation: bh-rise 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	.sheet.good {
		border-color: var(--good);
	}
	.sheet.bad {
		border-color: var(--bad);
	}
	.fb-head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.burst {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		animation: bh-pop 0.45s ease;
	}
	.good .burst {
		background: var(--good);
		color: var(--on-good);
	}
	.bad .burst {
		background: var(--bad);
		color: var(--on-bad);
	}
	.big {
		flex: 1;
		font-family: var(--display);
		font-size: 1.35rem;
		line-height: 1.15;
	}
	.good .big {
		color: var(--good);
	}
	.bad .big {
		color: var(--bad);
	}
	.xp-float {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.3rem;
		color: var(--accent-ink);
		animation: xp-up 0.9s ease both;
	}
	.chips {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}
	.chips :global(svg) {
		color: var(--flame);
	}
	.link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		justify-self: start;
		background: none;
		border: none;
		padding: 0;
		color: var(--primary-soft);
		font-weight: 700;
		cursor: pointer;
		min-height: 36px;
	}
	.got-it {
		position: relative;
		overflow: hidden;
		isolation: isolate;
	}
	.got-it .fill {
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--accent);
		z-index: -1;
		transition: width 0.2s linear;
	}
	.got-it.waiting {
		background: color-mix(in srgb, var(--accent) 35%, var(--surface-2));
		cursor: wait;
	}
	.report-row {
		display: flex;
		justify-content: center;
	}
	.report,
	.reported {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		margin: 0;
		padding: 0 10px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--text-dim);
	}
	.report {
		background: none;
		border: 0;
		border-radius: 10px;
		cursor: pointer;
	}
	.report:hover {
		color: var(--text);
		text-decoration: underline;
	}
	.done {
		padding-top: 24px;
		padding-bottom: 40px;
	}
	@keyframes xp-up {
		0% {
			opacity: 0;
			transform: translateY(14px) scale(0.8);
		}
		60% {
			opacity: 1;
			transform: translateY(-4px) scale(1.1);
		}
		100% {
			transform: translateY(0) scale(1);
		}
	}
</style>
