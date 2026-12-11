<script lang="ts">
	// Boss round (PLAN.md §4 "Boss rounds"): the world's hardest questions, 3 hearts,
	// a health bar the player knocks down with each correct answer.
	import { resolve } from '$app/paths';
	import { onDestroy, onMount, tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MathStyles from '#lib/components/MathStyles.svelte';
	import ShortcutCard from '#lib/components/ShortcutCard.svelte';
	import { techniques } from '#lib/content/techniques.ts';
	import type { ChoiceId, QuestionItem, WorldInfo } from '#lib/content/types.ts';
	import { isGridCorrect } from '#lib/engine/answer.ts';
	import { answerXp } from '#lib/engine/scoring.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { recordOnlineAttempt } from '#lib/state/attempts.ts';
	import { playFeedback } from '#lib/state/feedback-audio.ts';
	import { currentDifficulty, refreshDifficulty } from '#lib/state/difficulty.ts';
	import { BOSS_HEARTS, BOSS_QUESTIONS, bossHp, bossWinXp, pickBoss } from '../boss.ts';
	import { makeRng, newSeed } from '../rng.ts';
	import { games } from '../store.svelte.ts';

	let { world, pool, onStart }: { world: WorldInfo; pool: QuestionItem[]; onStart: () => void } = $props();

	type Phase = 'intro' | 'question' | 'feedback' | 'won' | 'lost';
	let phase = $state<Phase>('intro');
	let items = $state<QuestionItem[]>([]);
	let idx = $state(0);
	let hp = $state(0);
	let maxHp = $state(1);
	let hearts = $state(BOSS_HEARTS);
	let selected = $state<ChoiceId | null>(null);
	let gridInput = $state('');
	let lastCorrect = $state(false);
	let timedOut = $state(false);
	let streak = 0;
	let earned = $state(0);
	let bonus = $state(0);
	let firstTrophy = $state(false);
	let correctCount = $state(0);
	let missed: string[] = [];
	let announce = $state('');
	let hitKey = $state(0);
	let starting = $state(false);
	let disposed = false;

	let shownAt = 0;
	let elapsed = $state(0);
	let clock: ReturnType<typeof setInterval> | undefined;
	let actionBtn = $state<HTMLButtonElement>();
	let gridEl = $state<HTMLInputElement>();
	let endEl = $state<HTMLElement>();

	const item = $derived(items[idx]);
	const timed = $derived(progress.data.settings.timerMode === 'normal');
	const limitMs = $derived(world.secPerQuestion * 1000);
	const timeLeft = $derived(Math.max(0, limitMs - elapsed));
	const canCheck = $derived(phase === 'question' && (item?.format === 'mcq' ? selected !== null : gridInput.trim() !== ''));
	const technique = $derived(item ? techniques[item.shortcut.technique] : undefined);

	async function start() {
		if (starting) return;
		starting = true;
		await refreshDifficulty();
		if (disposed) return;
		starting = false;
		progress.init();
		games.init();
		onStart();
		items = pickBoss(pool, BOSS_QUESTIONS, makeRng(newSeed()), currentDifficulty());
		maxHp = bossHp(items.length);
		hp = maxHp;
		hearts = BOSS_HEARTS;
		idx = 0;
		streak = 0;
		earned = bonus = correctCount = 0;
		firstTrophy = false;
		missed = [];
		showQuestion();
	}

	function showQuestion() {
		selected = null;
		gridInput = '';
		timedOut = false;
		shownAt = performance.now();
		elapsed = 0;
		phase = 'question';
		announce = `Question ${idx + 1}. ${hearts} hearts left. Boss health ${hp} of ${maxHp}.`;
		if (items[idx]?.format === 'grid') tick().then(() => gridEl?.focus());
	}

	function check(outOfTime = false) {
		if (!item || phase !== 'question' || (!outOfTime && !canCheck)) return;
		const timeMs = performance.now() - shownAt;
		const correct =
			!outOfTime && (item.format === 'mcq' ? selected === item.answer : isGridCorrect(gridInput, item.answer));
		playFeedback(correct);
		const isReview = progress.isReview(item);
		streak = correct ? streak + 1 : 0;
		const xp = answerXp({ correct, difficulty: item.difficulty, streak, timeMs, timeSec: item.timeSec, timed, isReview });
		progress.recordAnswer(item, correct);
		if (!outOfTime) recordOnlineAttempt(item.id, item.rev, item.format === 'mcq' ? selected ?? '' : gridInput, correct);
		progress.addXp(xp.total);
		earned += xp.total;
		lastCorrect = correct;
		timedOut = outOfTime;
		if (correct) {
			hp -= 1;
			correctCount += 1;
			hitKey += 1;
		} else {
			hearts -= 1;
			missed.push(item.id);
		}
		const answerText = item.format === 'mcq' ? `choice ${item.answer}` : item.answer.value;
		announce = correct
			? `Hit! Boss health ${hp} of ${maxHp}. Plus ${xp.total} XP.`
			: `${outOfTime ? 'Out of time.' : 'Missed.'} You lose a heart, ${hearts} left. The answer is ${answerText}.`;
		phase = 'feedback';
		tick().then(() => actionBtn?.focus());
	}

	function next() {
		if (phase !== 'feedback') return;
		if (hp <= 0) return end(true);
		if (hearts <= 0 || idx + 1 >= items.length) return end(false);
		idx += 1;
		showQuestion();
	}

	function end(won: boolean) {
		if (won) {
			bonus = bossWinXp(hearts);
			progress.addXp(bonus);
		}
		firstTrophy = games.recordBoss(world.id, won, hearts, missed);
		phase = won ? 'won' : 'lost';
		announce = won ? `Boss defeated! Plus ${bonus} bonus XP.` : 'The boss wins this time.';
		tick().then(() => {
			window.scrollTo({ top: 0 });
			endEl?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
		});
	}

	function onKey(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const inInput = e.target instanceof HTMLInputElement && e.target.type === 'text';
		if (phase === 'question' && item?.format === 'mcq' && !inInput) {
			const map: Record<string, ChoiceId> = { A: 'A', B: 'B', C: 'C', D: 'D', '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
			const c = map[e.key.toUpperCase()];
			if (c) {
				selected = c;
				e.preventDefault();
				return;
			}
		}
		if (e.key === 'Enter' && phase === 'question' && canCheck) {
			e.preventDefault();
			check();
		}
	}

	let fightBtn = $state<HTMLButtonElement>();
	onMount(() => {
		void refreshDifficulty();
		tick().then(() => fightBtn?.focus());
		clock = setInterval(() => {
			if (phase !== 'question') return;
			elapsed = performance.now() - shownAt;
			if (timed && elapsed >= limitMs) check(true);
		}, 200);
	});
	onDestroy(() => {
		disposed = true;
		clearInterval(clock);
	});

	const worldHref = $derived(resolve('/world/[world]', { world: world.id }));
</script>

<svelte:window onkeydown={onKey} />
<MathStyles />
<div class="sr-only" aria-live="polite">{announce}</div>

{#if phase === 'intro'}
	<main class="wrap intro">
		<a class="chip back" href={worldHref}><Icon name="back" size={16} /> {world.name}</a>
		<div class="arena card">
			<span class="boss-face idle" aria-hidden="true"><Icon name="shield" size={64} stroke={1.8} /></span>
			<p class="eyebrow">Boss round</p>
			<h1>{world.name} Gauntlet</h1>
			<p class="dim">The hardest questions from across this world. Knock the boss's health to zero before you run out of hearts.</p>
		</div>
		<ul class="rules">
			<li><Icon name="heart" size={18} /> <span><strong>{BOSS_HEARTS} hearts.</strong> Every miss costs one.</span></li>
			<li><Icon name="bolt" size={18} /> <span><strong>{bossHp(Math.min(BOSS_QUESTIONS, pool.length))} hits</strong> to win, from up to {Math.min(BOSS_QUESTIONS, pool.length)} questions.</span></li>
			<li><Icon name="timer" size={18} stroke={2} /> <span>{#if timed}<strong>{world.secPerQuestion} s</strong> per question, real exam pace.{:else}Relaxed mode: no clock.{/if}</span></li>
			<li><Icon name="trophy" size={18} stroke={2} /> <span>Win for a trophy and <strong>+{bossWinXp(0)} XP</strong>, plus {bossWinXp(1) - bossWinXp(0)} per heart left.</span></li>
		</ul>
		<button class="btn btn-accent btn-block" bind:this={fightBtn} disabled={starting} onclick={start}><Icon name="play" size={18} /> Fight</button>
	</main>
{:else if phase === 'won' || phase === 'lost'}
	<main class="wrap end" bind:this={endEl}>
		<div class="arena card result" class:win={phase === 'won'}>
			{#if phase === 'won'}
				<span class="trophy-big" aria-hidden="true"><Icon name="trophy" size={72} stroke={1.8} /></span>
				{#if firstTrophy}<span class="new-tag">New trophy</span>{/if}
				<h1 tabindex="-1">Boss defeated!</h1>
				<p class="dim">{world.name} Gauntlet cleared with {hearts} {hearts === 1 ? 'heart' : 'hearts'} to spare.</p>
				<p class="xp">+{earned + bonus} XP</p>
			{:else}
				<span class="boss-face gloat" aria-hidden="true"><Icon name="shield" size={64} stroke={1.8} /></span>
				<h1 tabindex="-1">The boss wins this time</h1>
				<p class="dim">Complete a review round before your rematch.</p>
				{#if earned > 0}<p class="xp">+{earned} XP</p>{/if}
			{/if}
		</div>
		<dl class="stats">
			<div class="stat"><dt>Hits</dt><dd>{correctCount}/{maxHp}</dd></div>
			<div class="stat"><dt>Hearts left</dt><dd>{hearts}</dd></div>
			<div class="stat"><dt>Win bonus</dt><dd>+{bonus}</dd></div>
		</dl>
		<div class="actions">
			{#if phase === 'won'}
				<button class="btn btn-primary btn-block" disabled={starting} onclick={start}><Icon name="refresh" size={18} /> Fight again</button>
			{:else}
				<a class="btn btn-primary btn-block" href={`${resolve('/review')}?boss=${encodeURIComponent(world.id)}`}><Icon name="refresh" size={18} /> Review for a rematch</a>
			{/if}
			<a class="btn btn-ghost btn-block" href={worldHref}>Back to {world.name}</a>
		</div>
	</main>
{:else if item}
	<header class="fight-head wrap">
		<a class="exit" href={worldHref} aria-label="Leave boss round"><Icon name="x" size={20} /></a>
		<div class="hearts" role="img" aria-label="{hearts} of {BOSS_HEARTS} hearts">
			{#each Array.from({ length: BOSS_HEARTS }, (_, i) => i) as i (i)}
				{#key i < hearts}
					<span class="heart" class:lost={i >= hearts}><Icon name="heart" size={24} /></span>
				{/key}
			{/each}
		</div>
		<span class="qn">Q{idx + 1}</span>
	</header>

	<main class="wrap fight">
		<div class="bossbar card">
			{#key hitKey}
				<span class="boss-face small" class:hit={hitKey > 0} aria-hidden="true"><Icon name="shield" size={30} stroke={2} /></span>
			{/key}
			<div class="hpwrap">
				<div class="hplabel"><strong>{world.name} Gauntlet</strong><span>{hp}/{maxHp}</span></div>
				<div class="hp" role="progressbar" aria-label="Boss health" aria-valuemin={0} aria-valuemax={maxHp} aria-valuenow={hp}>
					<span style:width="{(hp / maxHp) * 100}%"></span>
				</div>
			</div>
		</div>

		{#if timed}
			<div class="timer" class:low={timeLeft < 15000} aria-hidden="true">
				<span style:width="{phase === 'question' ? (timeLeft / limitMs) * 100 : 0}%"></span>
			</div>
		{/if}

		{#key item.id}
			<div class="q-in">
				{#if item.passageHtml}<div class="card passage rich">{@html item.passageHtml}</div>{/if}
				<div class="stem card rich" id="stem-{item.id}">{@html item.stemHtml}</div>

				{#if item.format === 'mcq'}
					<fieldset class="choices" aria-labelledby="stem-{item.id}" disabled={phase !== 'question'}>
						{#each item.choices as c (c.id)}
							{@const isAnswer = phase === 'feedback' && c.id === item.answer}
							{@const isWrongPick = phase === 'feedback' && c.id === selected && !lastCorrect}
							<label class="choice" class:selected={selected === c.id} class:correct={isAnswer} class:wrong={isWrongPick}>
								<input type="radio" name="boss-{item.id}" value={c.id} bind:group={selected} />
								<span class="letter" aria-hidden="true">{c.id}</span>
								<span class="rich text">{@html c.html}</span>
								{#if isAnswer}<span class="mark" role="img" aria-label="correct answer"><Icon name="check" size={20} stroke={3} /></span>{/if}
								{#if isWrongPick}<span class="mark" role="img" aria-label="your answer"><Icon name="x" size={20} stroke={3} /></span>{/if}
							</label>
						{/each}
					</fieldset>
				{:else}
					<div class="grid-answer">
						<label for="boss-grid-{item.id}" class="dim">Your answer (a number or a fraction like 7/2)</label>
						<input
							id="boss-grid-{item.id}"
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
				<div class="fb-head">
					<span class="burst" aria-hidden="true"><Icon name={lastCorrect ? 'bolt' : 'heart'} size={24} /></span>
					<strong class="big">
						{#if lastCorrect}{hp <= 0 ? 'Final blow!' : 'Direct hit!'}{:else if timedOut}Out of time: −1 heart{:else}Ouch: −1 heart{/if}
					</strong>
				</div>
				{#if !lastCorrect}<ShortcutCard {item} {technique} />{/if}
				<button class="btn btn-block {lastCorrect ? 'btn-good' : 'btn-accent'}" bind:this={actionBtn} onclick={next}>
					{#if hp <= 0}Claim victory{:else if hearts <= 0 || idx + 1 >= items.length}See result{:else}Next question{/if}
					<Icon name="arrow" size={18} />
				</button>
			</section>
		{:else}
			<button class="btn btn-primary btn-block" disabled={!canCheck} onclick={() => check()}>Strike</button>
		{/if}
	</main>
{/if}

<style>
	.intro,
	.end {
		display: grid;
		gap: 16px;
		padding-top: 16px;
		padding-bottom: 40px;
		animation: bh-rise 0.3s ease;
	}
	.back {
		justify-self: start;
		color: var(--text-dim);
	}
	.arena {
		display: grid;
		justify-items: center;
		gap: 6px;
		padding: 28px 18px 22px;
		text-align: center;
		border-radius: 24px;
		background:
			radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--bad) 22%, transparent), transparent 60%),
			var(--surface);
	}
	.arena p {
		margin: 0;
	}
	.arena h1 {
		font-size: 2rem;
	}
	.arena h1:focus {
		outline: none;
	}
	.eyebrow {
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--bad);
	}
	.boss-face {
		display: grid;
		place-items: center;
		width: 112px;
		height: 112px;
		border-radius: 50%;
		background: var(--bad-bg);
		color: var(--bad);
		border: 4px solid var(--bad);
		box-shadow: 0 6px 0 color-mix(in srgb, var(--bad) 55%, black);
		margin-bottom: 8px;
	}
	.boss-face.idle,
	.boss-face.gloat {
		animation: bh-float 3s ease-in-out infinite;
	}
	.boss-face.small {
		flex: none;
		width: 52px;
		height: 52px;
		border-width: 3px;
		box-shadow: 0 4px 0 color-mix(in srgb, var(--bad) 55%, black);
		margin: 0;
	}
	.boss-face.hit {
		animation: boss-hit 0.5s ease;
	}
	@keyframes boss-hit {
		0% {
			transform: scale(1);
			filter: brightness(1);
		}
		25% {
			transform: scale(0.85) rotate(-10deg);
			filter: brightness(2.2);
		}
		60% {
			transform: scale(1.08) rotate(6deg);
		}
		100% {
			transform: scale(1);
		}
	}
	.rules {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.rules li {
		display: flex;
		gap: 10px;
		align-items: baseline;
	}
	.rules :global(svg) {
		flex: none;
		color: var(--bad);
		transform: translateY(3px);
	}

	.result.win {
		background:
			radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--gold) 30%, transparent), transparent 65%),
			var(--surface);
	}
	.trophy-big {
		display: grid;
		place-items: center;
		width: 128px;
		height: 128px;
		border-radius: 50%;
		background: var(--gold);
		color: #3a2600;
		box-shadow:
			0 8px 0 color-mix(in srgb, var(--gold) 55%, black),
			0 0 50px color-mix(in srgb, var(--gold) 55%, transparent);
		margin-bottom: 8px;
		animation: bh-pop 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.4) both;
	}
	.new-tag {
		padding: 3px 11px;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent);
		font-size: 0.74rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		animation: bh-pop 0.5s 0.3s ease both;
	}
	.xp {
		margin-top: 8px !important;
		padding: 4px 14px;
		border-radius: 999px;
		background: var(--primary);
		color: var(--on-primary);
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.2rem;
	}
	.stats {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
	}
	.stat {
		padding: 12px;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--border);
	}
	dt {
		font-size: 0.72rem;
		font-weight: 700;
		color: var(--text-dim);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	dd {
		margin: 2px 0 0;
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.35rem;
	}
	.actions {
		display: grid;
		gap: 12px;
	}

	.fight-head {
		display: flex;
		align-items: center;
		gap: 12px;
		padding-top: 14px;
		padding-bottom: 10px;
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
	.hearts {
		flex: 1;
		display: flex;
		gap: 6px;
	}
	.heart {
		display: grid;
		color: var(--bad);
		animation: bh-pop 0.3s ease;
	}
	.heart.lost {
		color: var(--surface-2);
		animation: bh-shake 0.45s ease;
	}
	.qn {
		font-family: var(--display);
		font-weight: 800;
		color: var(--text-dim);
	}
	.fight {
		display: grid;
		gap: 14px;
		padding-bottom: 40px;
	}
	.bossbar {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 14px;
		border-color: color-mix(in srgb, var(--bad) 45%, var(--border));
	}
	.hpwrap {
		flex: 1;
		display: grid;
		gap: 6px;
	}
	.hplabel {
		display: flex;
		justify-content: space-between;
		font-size: 0.9rem;
	}
	.hplabel span {
		font-family: var(--display);
		font-weight: 800;
		color: var(--bad);
	}
	.hp {
		height: 14px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.hp span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, var(--bad), var(--flame));
		transition: width 0.5s cubic-bezier(0.3, 1.4, 0.5, 1);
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
		background: var(--primary-soft);
		transition: width 0.2s linear;
	}
	.timer.low span {
		background: var(--bad);
	}
	.q-in {
		display: grid;
		gap: 14px;
		animation: bh-rise 0.3s ease;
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
	.choice:hover {
		border-color: var(--primary-soft);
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
	.mark {
		display: grid;
		place-items: center;
	}
	.choice.correct {
		border-color: var(--good);
		background: var(--good-bg);
		box-shadow: 0 4px 0 var(--good-edge);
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
		outline: none;
	}
	.grid-answer input.correct {
		border-color: var(--good);
		background: var(--good-bg);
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
	}
	.good .big {
		color: var(--good);
	}
	.bad .big {
		color: var(--bad);
	}
</style>
