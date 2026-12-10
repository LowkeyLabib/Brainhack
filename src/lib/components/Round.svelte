<script lang="ts">
	import { resolve } from '$app/paths';
	import { onDestroy, onMount, tick } from 'svelte';
	import Results, { type RoundLog } from './Results.svelte';
	import ShortcutCard from './ShortcutCard.svelte';
	import { catalog } from '#lib/content/load.ts';
	import type { ChoiceId, QuestionItem, SkillInfo, WorldInfo } from '#lib/content/types.ts';
	import { isGridCorrect } from '#lib/engine/answer.ts';
	import { levelFromXp } from '#lib/engine/levels.ts';
	import { tier, type Tier } from '#lib/engine/rating.ts';
	import { answerXp, comboMultiplier, roundBonus, XP, type AnswerXp } from '#lib/engine/scoring.ts';
	import { pickRound } from '#lib/engine/select.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { world, skill, pool }: { world: WorldInfo; skill: SkillInfo; pool: QuestionItem[] } = $props();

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

	let shownAt = 0;
	let elapsed = $state(0);
	let clock: ReturnType<typeof setInterval> | undefined;
	let feedbackBtn = $state<HTMLButtonElement>();
	let gridEl = $state<HTMLInputElement>();
	let resultsEl = $state<HTMLElement>();

	const item = $derived(items[idx]);
	const timed = $derived(progress.data.settings.timerMode === 'normal');
	const technique = $derived(item ? catalog.techniques[item.shortcut.technique] : undefined);
	const timeLeftPct = $derived(item ? Math.max(0, 1 - elapsed / (item.timeSec * 1000)) : 1);
	const overtime = $derived(item ? elapsed > item.timeSec * 1000 : false);
	const canCheck = $derived(
		phase === 'question' && (item?.format === 'mcq' ? selected !== null : gridInput.trim() !== '')
	);
	const gotItReady = $derived(phase === 'feedback' && !lastCorrect && elapsed >= gotItAt);
	const gotItWait = $derived(Math.max(0, Math.ceil((gotItAt - elapsed) / 1000)));

	function startRound() {
		progress.init();
		const st = progress.skill(world.exam, skill.id);
		levelBefore = progress.level;
		tierBefore = tier(st);
		items = pickRound(pool, st?.rating ?? 1000, progress.data.items, ROUND_SIZE, Date.now());
		idx = 0;
		streak = 0;
		maxCombo = 0;
		log = [];
		newCards = [];
		bonus = 0;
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
		bonus = roundBonus(correct, log.length);
		progress.addXp(bonus);
		tierAfter = tier(progress.skill(world.exam, skill.id));
		phase = 'done';
		announce = `Round complete. ${correct} of ${log.length} correct.`;
		tick().then(() => resultsEl?.querySelector<HTMLElement>('h1')?.focus());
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
		startRound();
		clock = setInterval(() => {
			if (phase === 'question' || phase === 'feedback') elapsed = performance.now() - shownAt;
		}, 200);
	});
	onDestroy(() => clearInterval(clock));
</script>

<svelte:window onkeydown={onKey} />

<div class="sr-only" aria-live="polite">{announce}</div>

{#if phase === 'done'}
	<div class="wrap done" bind:this={resultsEl}>
		<Results
			{world}
			{skill}
			{log}
			{bonus}
			{maxCombo}
			{levelBefore}
			levelAfter={levelFromXp(progress.data.xp)}
			{tierBefore}
			{tierAfter}
			{newCards}
			onReplay={startRound}
		/>
	</div>
{:else}
	<header class="round-head wrap">
		<a class="exit" href={resolve('/world/[world]', { world: world.id })} aria-label="Leave round">✕</a>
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
			{#if streak >= 3}🔥 ×{comboMultiplier(streak)}{:else}{idx + 1}/{items.length}{/if}
		</span>
	</header>

	{#if item}
		<main class="wrap q">
			{#if timed}
				<div class="timer" class:over={overtime} aria-hidden="true">
					<span style:width="{(phase === 'question' ? timeLeftPct : 0) * 100}%"></span>
				</div>
			{/if}

			<p class="skill-label dim">{skill.name} · {'●'.repeat(item.difficulty)}<span class="faint">{'●'.repeat(5 - item.difficulty)}</span></p>

			{#if item.passageHtml}
				<div class="card passage rich">{@html item.passageHtml}</div>
			{/if}
			<div class="stem rich" id="stem-{item.id}">{@html item.stemHtml}</div>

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
							{#if isAnswer}<span class="mark" aria-label="correct answer">✓</span>{/if}
							{#if isWrongPick}<span class="mark" aria-label="your answer">✗</span>{/if}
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

			{#if phase === 'feedback'}
				<section class="feedback card" class:good={lastCorrect} class:bad={!lastCorrect}>
					{#if lastCorrect && lastXp}
						<div class="fb-head">
							<strong class="big">Correct! +{lastXp.total} XP</strong>
							<span class="chips">
								{#if lastXp.fast}<span class="chip">⚡ Fast +25%</span>{/if}
								{#if lastXp.multiplier > 1}<span class="chip">🔥 Combo ×{lastXp.multiplier}</span>{/if}
								{#if lastXp.comeback}<span class="chip">🔁 Comeback +{lastXp.comeback}</span>{/if}
							</span>
						</div>
						{#if peek}
							<ShortcutCard {item} {technique} newCard={cardIsNew} />
						{:else}
							<button class="link" onclick={openShortcut}>See the shortcut</button>
						{/if}
						<button class="btn btn-primary btn-block" bind:this={feedbackBtn} onclick={next}>
							{idx + 1 >= items.length ? 'See results' : 'Next'}
						</button>
					{:else}
						<div class="fb-head"><strong class="big">Not quite. Here's the shortcut.</strong></div>
						<ShortcutCard {item} {technique} newCard={cardIsNew} />
						<button
							class="btn btn-accent btn-block"
							bind:this={feedbackBtn}
							onclick={gotIt}
							aria-disabled={!gotItReady}
							class:waiting={!gotItReady}
						>
							{#if gotItReady}Got it +{XP.GOT_IT} XP{:else}Read the shortcut… {gotItWait}{/if}
						</button>
					{/if}
				</section>
			{:else}
				<div class="actions">
					<button class="btn btn-primary btn-block" disabled={!canCheck} onclick={check}>Check</button>
				</div>
			{/if}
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
		padding-top: 12px;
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
		border-radius: 50%;
		color: var(--text-dim);
		text-decoration: none;
		font-size: 1.2rem;
		flex: none;
	}
	.exit:hover {
		background: var(--surface-2);
	}
	.segments {
		flex: 1;
		display: flex;
		gap: 4px;
	}
	.segments span {
		flex: 1;
		height: 10px;
		border-radius: 999px;
		background: var(--surface-2);
		border: 1px solid var(--border);
		transition: background 0.2s;
	}
	.segments .current {
		background: var(--primary);
		opacity: 0.35;
	}
	.segments .good {
		background: var(--good);
		border-color: var(--good);
	}
	.segments .bad {
		background: var(--bad);
		border-color: var(--bad);
	}
	.combo {
		flex: none;
		min-width: 52px;
		text-align: right;
		font-weight: 800;
		font-size: 0.95rem;
		color: var(--text-dim);
	}
	.combo.hot {
		color: var(--warn);
		animation: pulse 0.6s ease;
	}
	.q {
		display: grid;
		gap: 14px;
		padding-bottom: 40px;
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
		background: var(--primary);
		transition: width 0.2s linear;
	}
	.timer.over span {
		background: var(--warn);
	}
	.skill-label {
		margin: 0;
		font-size: 0.85rem;
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.faint {
		opacity: 0.25;
	}
	.passage {
		padding: 14px 16px;
		font-size: 1.02rem;
	}
	.stem {
		font-size: 1.1rem;
		font-weight: 500;
	}
	.choices {
		border: 0;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
		min-width: 0;
	}
	.choice {
		position: relative;
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		padding: 10px 14px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--surface);
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s,
			transform 0.08s;
	}
	.choice:hover {
		border-color: var(--primary);
	}
	.choice:active {
		transform: scale(0.99);
	}
	.choice input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.choice:has(input:focus-visible) {
		outline: 3px solid var(--primary);
		outline-offset: 2px;
	}
	.choice.selected {
		border-color: var(--primary);
		background: var(--surface-2);
	}
	.letter {
		flex: none;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 8px;
		border: 2px solid var(--border);
		font-weight: 800;
		font-size: 0.9rem;
		color: var(--text-dim);
	}
	.selected .letter {
		background: var(--primary);
		border-color: var(--primary);
		color: var(--on-primary);
	}
	.text {
		flex: 1;
		min-width: 0;
	}
	.mark {
		font-weight: 900;
		font-size: 1.2rem;
	}
	.choice.correct {
		border-color: var(--good);
		background: var(--good-bg);
		animation: pop 0.35s ease;
	}
	.choice.correct .letter {
		background: var(--good);
		border-color: var(--good);
		color: #fff;
	}
	.choice.wrong {
		border-color: var(--bad);
		background: var(--bad-bg);
		animation: shake 0.35s ease;
	}
	.choice.wrong .letter {
		background: var(--bad);
		border-color: var(--bad);
		color: #fff;
	}
	fieldset:disabled .choice {
		cursor: default;
	}
	fieldset:disabled .choice:not(.correct):not(.wrong) {
		opacity: 0.6;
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
		font-size: 1.4rem;
		font-weight: 700;
		padding: 12px 14px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--surface);
		color: var(--text);
		width: 100%;
		max-width: 240px;
	}
	.grid-answer input:focus {
		border-color: var(--primary);
		outline: none;
	}
	.grid-answer input.correct {
		border-color: var(--good);
		background: var(--good-bg);
	}
	.grid-answer input.wrong {
		border-color: var(--bad);
		background: var(--bad-bg);
		animation: shake 0.35s ease;
	}
	.feedback {
		display: grid;
		gap: 12px;
		padding: 16px;
		border-width: 2px;
		animation: rise 0.25s ease;
	}
	.feedback.good {
		border-color: var(--good);
	}
	.feedback.bad {
		border-color: var(--bad);
	}
	.fb-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.big {
		font-size: 1.15rem;
	}
	.good .big {
		color: var(--good);
	}
	.bad .big {
		color: var(--bad);
	}
	.chips {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}
	.chip {
		font-size: 0.8rem;
		font-weight: 700;
		padding: 2px 10px;
		border-radius: 999px;
		background: var(--surface-2);
	}
	.link {
		background: none;
		border: none;
		padding: 0;
		color: var(--primary);
		font-weight: 600;
		text-align: left;
		cursor: pointer;
		min-height: 32px;
	}
	.waiting {
		opacity: 0.55;
		cursor: wait;
	}
	.done {
		padding-top: 24px;
		padding-bottom: 40px;
	}
	@keyframes pop {
		50% {
			transform: scale(1.02);
		}
	}
	@keyframes shake {
		20%,
		60% {
			transform: translateX(-5px);
		}
		40%,
		80% {
			transform: translateX(5px);
		}
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	@keyframes pulse {
		50% {
			transform: scale(1.15);
		}
	}
</style>
